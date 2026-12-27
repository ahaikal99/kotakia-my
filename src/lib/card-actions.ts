"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, rsvps, wishes } from "@/db/schema";
import { cardDetailsSchema } from "./card-schema";
import { clientIp, hit } from "./rate-limit";
import { readSettings } from "./settings";

// Action AWAM untuk tetamu (tiada log masuk). Semua input disahkan di sini.
export type GuestResult = { ok: true; message: string; pending?: boolean } | { ok: false; error: string };

const HOUR = 60 * 60 * 1000;
const name = z.string().trim().min(2, "Sila isi nama anda").max(60, "Nama terlalu panjang");
const phone = z
  .string()
  .trim()
  .max(20)
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^\+?[0-9]{9,15}$/.test(v), "Nombor telefon tidak sah");

async function liveCard(slug: string) {
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return null;
  const settings = await readSettings();
  const [card] = await db
    .select({ id: cards.id, details: cards.details })
    .from(cards)
    .where(
      and(
        eq(cards.slug, slug),
        eq(cards.isPublished, true),
        sql`(${cards.eventDate} is null or ${cards.eventDate} + make_interval(days => ${settings.kad.tempohAktifHari}) >= now())`,
      ),
    );
  return card ? { id: card.id, details: cardDetailsSchema.parse(card.details ?? {}), settings } : null;
}

const rsvpSchema = z.object({
  name,
  phone,
  attending: z.boolean(),
  pax: z.number().int().min(0).max(20),
  website: z.string().max(0).optional(), // honeypot: mesti kosong
});

export async function submitRsvp(slug: string, input: z.input<typeof rsvpSchema>): Promise<GuestResult> {
  const ip = await clientIp();
  if (!hit(`rsvp:${ip}`, 10, HOUR)) return { ok: false, error: "Terlalu banyak cubaan. Sila cuba sebentar lagi." };
  const p = rsvpSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };

  const card = await liveCard(slug);
  if (!card) return { ok: false, error: "Kad ini tidak lagi menerima RSVP." };
  const { rsvp } = card.details;
  if (!rsvp.enabled) return { ok: false, error: "RSVP tidak dibuka untuk majlis ini." };
  if (rsvp.deadline && new Date(rsvp.deadline).getTime() < Date.now()) return { ok: false, error: "Tarikh tutup RSVP telah berlalu." };

  const pax = p.data.attending ? Math.min(Math.max(p.data.pax, 1), rsvp.maxPax) : 0;
  const values = { guestName: p.data.name, phone: p.data.phone, attending: p.data.attending, pax };

  // Satu RSVP bagi setiap nombor telefon: hantar semula = kemas kini
  const [existing] = await db
    .select({ id: rsvps.id })
    .from(rsvps)
    .where(and(eq(rsvps.cardId, card.id), eq(rsvps.phone, p.data.phone)));

  // Had tetamu ikut pakej yang dibeli (null = tanpa had)
  if (pax > 0) {
    const [{ max, used }] = await db.execute<{ max: number | null; used: number }>(sql`
      select (select p.max_guests from orders o join packages p on p.id = o.package_id join cards c on c.order_id = o.id where c.id = ${card.id}) as max,
             coalesce((select sum(pax) from rsvps where card_id = ${card.id} and attending ${existing ? sql`and id <> ${existing.id}` : sql``}), 0)::int as used`);
    if (max != null && used + pax > max) {
      const left = Math.max(0, max - used);
      return { ok: false, error: left ? `Maaf, hanya ${left} tempat lagi yang tinggal untuk majlis ini.` : "Maaf, had tetamu untuk majlis ini telah penuh." };
    }
  }
  if (existing) await db.update(rsvps).set(values).where(eq(rsvps.id, existing.id));
  else await db.insert(rsvps).values({ cardId: card.id, ...values });

  const msg = p.data.attending
    ? `Terima kasih, ${p.data.name}! Kehadiran ${pax} orang telah direkodkan.`
    : `Terima kasih, ${p.data.name}. Maklum balas anda telah direkodkan.`;
  return { ok: true, message: existing ? `${msg} (RSVP anda dikemas kini)` : msg };
}

const wishSchema = z.object({
  name,
  message: z.string().trim().min(3, "Ucapan terlalu pendek").max(500, "Ucapan maksimum 500 aksara"),
  website: z.string().max(0).optional(),
});

export async function submitWish(slug: string, input: z.input<typeof wishSchema>): Promise<GuestResult> {
  const ip = await clientIp();
  if (!hit(`wish:${ip}`, 5, HOUR)) return { ok: false, error: "Terlalu banyak ucapan dihantar. Sila cuba sebentar lagi." };
  const p = wishSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };

  const card = await liveCard(slug);
  if (!card || !card.details.wishesEnabled) return { ok: false, error: "Ucapan tidak dibuka untuk kad ini." };

  // Pautan dalam ucapan biasanya spam: tahan untuk semakan walaupun kelulusan dimatikan
  const looksSpam = /https?:\/\/|www\.|\.com\b/i.test(p.data.message);
  const pending = card.settings.kad.ucapanPerluKelulusan || looksSpam;
  await db.insert(wishes).values({
    cardId: card.id,
    guestName: p.data.name,
    message: p.data.message,
    status: pending ? "pending" : "shown",
  });
  return {
    ok: true,
    pending,
    message: pending ? "Terima kasih! Ucapan anda akan dipaparkan selepas disemak." : "Terima kasih atas ucapan anda!",
  };
}
