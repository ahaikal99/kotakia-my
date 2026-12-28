"use server";

import { refresh } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, sessions, songs, templates, users, wishes } from "@/db/schema";
import { requireCustomer } from "./customer";
import { cardDetailsSchema } from "./card-schema";
import { hashPassword, verifyPassword } from "./password";
import { emailSchema, nameSchema, passwordSchema } from "./password-policy";
import { hit } from "./rate-limit";
import type { ActionResult } from "./template-actions";
import { GALLERY_MAX, SCHEDULE_MAX, videoEmbed } from "./card-slots";
import { deleteFile, fileUrl, saveFile } from "./storage";

// Setiap action menyemak sesi pelanggan dan pemilikan rekod, kerana action boleh dipanggil terus.
const id = z.uuid();
const fail = (error: string) => ({ ok: false as const, error });
const ok = { ok: true as const, data: undefined };

// ---------- Profil ----------
const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => v === "" || /^(\+?60|0)1[0-9]{7,9}$/.test(v), "Nombor telefon tidak sah (cth: 012-345 6789)");

export async function updateProfile(input: { name: string; email: string; phone: string }): Promise<ActionResult> {
  const me = await requireCustomer();
  const p = z.object({ name: nameSchema, email: emailSchema, phone }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const [clash] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(sql`lower(${users.email})`, p.data.email), ne(users.id, me.id)));
  if (clash) return fail("Emel ini sudah digunakan oleh akaun lain");
  await db.update(users).set({ name: p.data.name, email: p.data.email, phone: p.data.phone || null }).where(eq(users.id, me.id));
  refresh();
  return ok;
}

export async function changeMyPassword(input: { current: string; next: string }): Promise<ActionResult> {
  const me = await requireCustomer();
  if (!hit(`tukar-kata|${me.id}`, 6, 15 * 60 * 1000)) return fail("Terlalu banyak percubaan. Cuba lagi dalam 15 minit.");
  const p = passwordSchema.safeParse(input.next);
  if (!p.success) return fail(p.error.issues[0].message);
  const [u] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, me.id));
  if (!u?.hash || !(await verifyPassword(String(input.current ?? ""), u.hash))) return fail("Kata laluan semasa salah");
  await db.update(users).set({ passwordHash: await hashPassword(p.data) }).where(eq(users.id, me.id));
  // Log keluar peranti lain; kekalkan sesi semasa
  await db.delete(sessions).where(and(eq(sessions.userId, me.id), ne(sessions.id, me.sessionId)));
  return ok;
}

// ---------- Kad ----------
async function ownCard(cardId: string, userId: string) {
  if (!id.safeParse(cardId).success) return null;
  const [c] = await db
    .select({ id: cards.id, details: cards.details, fields: templates.fields })
    .from(cards)
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .where(and(eq(cards.id, cardId), eq(cards.userId, userId)));
  return c ?? null;
}

export async function setWishStatus(cardId: string, wishId: string, status: "shown" | "hidden"): Promise<ActionResult> {
  const me = await requireCustomer();
  if (!id.safeParse(wishId).success || !["shown", "hidden"].includes(status)) return fail("Permintaan tidak sah");
  const card = await ownCard(cardId, me.id);
  if (!card) return fail("Kad tidak ditemui");
  const [row] = await db
    .update(wishes)
    .set({ status })
    .where(and(eq(wishes.id, wishId), eq(wishes.cardId, card.id)))
    .returning({ id: wishes.id });
  if (!row) return fail("Ucapan tidak ditemui");
  refresh();
  return ok;
}

const text = (max: number) => z.string().trim().max(max, `Maksimum ${max} aksara`);
// Masa tempatan dari <input type="datetime-local"> (waktu Malaysia, UTC+8)
const localDt = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v), "Tarikh/masa tidak sah")
  .transform((v) => (v ? `${v}:00+08:00` : undefined));

const cardInput = z
  .object({
    values: z.record(z.string(), text(200)),
    title: text(120),
    startsAt: localDt,
    endsAt: localDt,
    venueName: text(120),
    venueAddress: text(300),
    contacts: z
      .array(
        z.object({
          name: text(60).min(1, "Nama kenalan diperlukan"),
          role: text(60),
          phone: z
            .string()
            .trim()
            .transform((v) => v.replace(/[\s-]/g, ""))
            .refine((v) => /^\+?[0-9]{9,15}$/.test(v), "Nombor telefon kenalan tidak sah"),
        }),
      )
      .max(6, "Maksimum 6 kenalan"),
    rsvpEnabled: z.boolean(),
    rsvpDeadline: localDt,
    maxPax: z.number().int().min(1, "Minimum 1 orang").max(20, "Maksimum 20 orang"),
    wishesEnabled: z.boolean(),
    // Tentatif: baris kosong diabaikan; undefined = tidak disunting (kekalkan)
    schedule: z
      .array(z.object({ time: text(40), title: text(80) }))
      .transform((rows) => rows.filter((r) => r.time || r.title))
      .refine((rows) => rows.every((r) => r.title), "Setiap baris tentatif perlu ada nama acara")
      .refine((rows) => rows.length <= SCHEDULE_MAX, `Maksimum ${SCHEDULE_MAX} baris tentatif`)
      .optional(),
    video: text(300).refine((v) => v === "" || !!videoEmbed(v), "Pautan video tidak disokong. Guna pautan YouTube atau Vimeo."),
    // Lagu latar: "template" = ikut lagu template, "none" = tanpa lagu, atau ID lagu dari menu Lagu
    song: z.union([z.literal("template"), z.literal("none"), z.uuid("Lagu tidak sah")]),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, { message: "Masa tamat mesti selepas masa mula", path: ["endsAt"] });

export type CardInput = z.input<typeof cardInput>;

export async function saveMyCard(cardId: string, input: CardInput): Promise<ActionResult> {
  const me = await requireCustomer();
  const card = await ownCard(cardId, me.id);
  if (!card) return fail("Kad tidak ditemui");
  const p = cardInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const v = p.data;
  if (v.song !== "template" && v.song !== "none") {
    const [s] = await db.select({ id: songs.id }).from(songs).where(and(eq(songs.id, v.song), eq(songs.isActive, true)));
    if (!s) return fail("Lagu ini tidak lagi tersedia. Sila pilih lagu lain.");
  }

  // Hanya medan yang wujud dalam template disimpan (abaikan kunci lain)
  const allowed = new Set(card.fields);
  const data = Object.fromEntries(Object.entries(v.values).filter(([k]) => allowed.has(k)));
  const old = cardDetailsSchema.parse(card.details ?? {});
  const details = cardDetailsSchema.parse({
    ...old, // kekalkan galeri & tetapan lain yang tidak disunting dalam borang ini
    title: v.title,
    startsAt: v.startsAt,
    endsAt: v.endsAt,
    // Koordinat peta hanya dikekalkan jika alamat tidak berubah
    venue:
      v.venueName || v.venueAddress
        ? { ...(old.venue?.address === v.venueAddress ? old.venue : {}), name: v.venueName, address: v.venueAddress }
        : undefined,
    contacts: v.contacts,
    rsvp: { enabled: v.rsvpEnabled, deadline: v.rsvpDeadline, maxPax: v.maxPax },
    wishesEnabled: v.wishesEnabled,
    video: v.video || undefined,
    schedule: v.schedule ?? old.schedule,
    songId: v.song === "template" || v.song === "none" ? undefined : v.song,
    songOff: v.song === "none" ? true : undefined,
  });
  await db
    .update(cards)
    .set({ data, details, eventDate: v.startsAt ? new Date(v.startsAt) : null })
    .where(and(eq(cards.id, card.id), eq(cards.userId, me.id)));
  refresh();
  return ok;
}

// ---------- Galeri gambar ----------
// Gambar disimpan terus (tanpa butang Simpan). Pelanggan mengecilkan gambar di pelayar dahulu.
const GALLERY_BYTES = 6 * 1024 * 1024;

function imageExt(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

async function saveGallery(cardId: string, userId: string, gallery: string[]) {
  const [c] = await db.select({ details: cards.details }).from(cards).where(and(eq(cards.id, cardId), eq(cards.userId, userId)));
  const details = cardDetailsSchema.parse({ ...cardDetailsSchema.parse(c?.details ?? {}), gallery });
  await db.update(cards).set({ details }).where(and(eq(cards.id, cardId), eq(cards.userId, userId)));
}

export async function uploadGalleryPhoto(cardId: string, form: FormData): Promise<ActionResult<{ key: string; url: string }>> {
  const me = await requireCustomer();
  if (!hit(`galeri|${me.id}`, 60, 60 * 60 * 1000)) return fail("Terlalu banyak muat naik. Cuba lagi sebentar.");
  const card = await ownCard(cardId, me.id);
  if (!card) return fail("Kad tidak ditemui");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Sila pilih gambar");
  if (file.size > GALLERY_BYTES) return fail("Gambar terlalu besar (maksimum 6MB)");
  const buf = await file.arrayBuffer();
  const ext = imageExt(new Uint8Array(buf.slice(0, 12)));
  if (!ext) return fail("Format tidak disokong. Guna JPG, PNG atau WEBP.");
  const current = cardDetailsSchema.parse(card.details ?? {}).gallery;
  if (current.length >= GALLERY_MAX) return fail(`Maksimum ${GALLERY_MAX} gambar`);
  const key = await saveFile("gallery", buf, ext);
  await saveGallery(card.id, me.id, [...current, key]);
  refresh();
  return { ok: true, data: { key, url: fileUrl(key) } };
}

export async function removeGalleryPhoto(cardId: string, key: string): Promise<ActionResult> {
  const me = await requireCustomer();
  const card = await ownCard(cardId, me.id);
  if (!card) return fail("Kad tidak ditemui");
  const current = cardDetailsSchema.parse(card.details ?? {}).gallery;
  if (!current.includes(key)) return fail("Gambar tidak ditemui");
  await saveGallery(card.id, me.id, current.filter((k) => k !== key));
  await deleteFile(key);
  refresh();
  return ok;
}

// Susun semula: mesti mengandungi gambar yang sama
export async function reorderGallery(cardId: string, keys: string[]): Promise<ActionResult> {
  const me = await requireCustomer();
  const card = await ownCard(cardId, me.id);
  if (!card) return fail("Kad tidak ditemui");
  const current = cardDetailsSchema.parse(card.details ?? {}).gallery;
  if (!Array.isArray(keys) || keys.length !== current.length || new Set(keys).size !== keys.length || !keys.every((k) => current.includes(k)))
    return fail("Susunan tidak sah. Muat semula halaman.");
  await saveGallery(card.id, me.id, keys);
  refresh();
  return ok;
}
