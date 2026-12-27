import "server-only";
import { cache } from "react";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, fonts, songs, templates, wishes } from "@/db/schema";
import { cardDetailsSchema, type CardDetails } from "./card-schema";
import { requireAdmin } from "./auth";
import { fileUrl } from "./storage";
import { readSettings } from "./settings";
import type { StoredDesign } from "./templates";
import { FIELDS } from "@/components/editor/constants";

// Data yang dihantar ke app kad tetamu. Hanya medan yang perlu dipaparkan (tiada data peribadi pemilik).
export type CardAppData = {
  slug: string;
  mode: "live" | "preview";
  design: StoredDesign;
  values: Record<string, string>;
  details: CardDetails;
  fonts: { family: string; source: "google" | "upload"; googleSpec: string | null; fileUrl: string | null }[];
  wishes: { id: string; name: string; message: string; at: string }[];
  attendingCount: number;
  showBranding: boolean;
  brandName: string;
  song: { title: string; artist: string | null; url: string } | null;
};

// Lagu latar: lagu yang dipilih (jika masih aktif); tanpa id → lagu aktif terbaru (pratonton)
async function findSong(songId?: string) {
  if (songId !== undefined && !/^[0-9a-f-]{36}$/i.test(songId)) return null;
  const [row] = await db
    .select({ title: songs.title, artist: songs.artist, key: songs.storageKey })
    .from(songs)
    .where(songId ? and(eq(songs.id, songId), eq(songs.isActive, true)) : eq(songs.isActive, true))
    .orderBy(desc(songs.createdAt))
    .limit(1);
  return row ? { title: row.title, artist: row.artist, url: fileUrl(row.key) } : null;
}

async function activeFonts() {
  const rows = await db
    .select({ family: fonts.family, source: fonts.source, googleSpec: fonts.googleSpec, storageKey: fonts.storageKey })
    .from(fonts)
    .where(eq(fonts.isActive, true));
  return rows.map((f) => ({ family: f.family, source: f.source, googleSpec: f.googleSpec, fileUrl: f.storageKey ? fileUrl(f.storageKey) : null }));
}

export type PublicCardResult = { status: "ok"; data: CardAppData } | { status: "expired"; title: string } | { status: "missing" };

// cache(): generateMetadata & halaman berkongsi satu bacaan DB setiap permintaan
export const getPublicCard = cache(async function getPublicCard(slug: string): Promise<PublicCardResult> {
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return { status: "missing" };
  const settings = await readSettings();
  const [row] = await db
    .select({
      id: cards.id,
      slug: cards.slug,
      data: cards.data,
      details: cards.details,
      design: templates.design,
      // Kad tamat tempoh N hari selepas majlis (Tetapan → Kad & Pesanan)
      expired: sql<boolean>`coalesce(${cards.eventDate} + make_interval(days => ${settings.kad.tempohAktifHari}) < now(), false)`,
    })
    .from(cards)
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .where(and(eq(cards.slug, slug), eq(cards.isPublished, true)));
  if (!row || !row.design) return { status: "missing" };

  const details = cardDetailsSchema.parse(row.details ?? {});
  if (row.expired) return { status: "expired", title: details.title };

  const [wishRows, [{ n }], fontList, song] = await Promise.all([
    db
      .select({ id: wishes.id, name: wishes.guestName, message: wishes.message, at: wishes.createdAt })
      .from(wishes)
      .where(and(eq(wishes.cardId, row.id), eq(wishes.status, "shown")))
      .orderBy(desc(wishes.createdAt))
      .limit(50),
    db.execute<{ n: number }>(sql`select coalesce(sum(pax), 0)::int as n from rsvps where card_id = ${row.id} and attending`),
    activeFonts(),
    details.songId ? findSong(details.songId) : null,
  ]);

  return {
    status: "ok",
    data: {
      slug: row.slug,
      mode: "live",
      design: row.design as StoredDesign,
      values: row.data ?? {},
      details,
      fonts: fontList,
      wishes: wishRows.map((w) => ({ ...w, at: w.at.toISOString() })),
      attendingCount: n,
      showBranding: settings.kad.paparJenama,
      brandName: settings.perniagaan.namaJenama,
      song,
    },
  };
});

// Pratonton app kad untuk admin: guna nilai contoh medan & maklumat majlis contoh
export async function getTemplateAppPreview(templateId: string): Promise<CardAppData | null> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(templateId)) return null;
  const [t] = await db.select({ name: templates.name, design: templates.design }).from(templates).where(eq(templates.id, templateId));
  if (!t?.design) return null;
  const settings = await readSettings();
  return {
    slug: "pratonton",
    mode: "preview",
    design: t.design as StoredDesign,
    values: Object.fromEntries(FIELDS.map((f) => [f.key, f.sample])),
    details: SAMPLE_DETAILS,
    fonts: await activeFonts(),
    wishes: [
      { id: "1", name: "Mak Long Zaitun", message: "Selamat pengantin baru. Semoga berkekalan hingga ke jannah.", at: new Date(0).toISOString() },
      { id: "2", name: "Faizal Ismail", message: "Tahniah! Jumpa di majlis nanti.", at: new Date(0).toISOString() },
    ],
    attendingCount: 128,
    showBranding: settings.kad.paparJenama,
    brandName: settings.perniagaan.namaJenama,
    song: await findSong(),
  };
}

const SAMPLE_DETAILS: CardDetails = cardDetailsSchema.parse({
  title: "Pratonton Kad",
  startsAt: "2027-01-16T11:00:00+08:00",
  endsAt: "2027-01-16T16:00:00+08:00",
  venue: { name: "Dewan Seri Melati", address: "Persiaran Perbandaran, Seksyen 14, 40000 Shah Alam, Selangor", lat: 3.0733, lng: 101.5185 },
  contacts: [
    { name: "Encik Rahman", role: "Bapa pengantin", phone: "+60123456789" },
    { name: "Puan Salmah", role: "Ibu pengantin", phone: "+60198765432" },
  ],
  rsvp: { enabled: true, maxPax: 5 },
  wishesEnabled: true,
});
