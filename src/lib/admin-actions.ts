"use server";

import { refresh, revalidateTag } from "next/cache";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, orders, packages, rsvps, sessions, users, wishes } from "@/db/schema";
import { requireAdmin } from "./auth";
import { LANDING_TAG } from "./landing-tag";
import { closeOpenAttempts, markPaidAndActivate } from "./payments";
import type { ActionResult } from "./template-actions";

// Semua action menyemak sesi pentadbir (action boleh dipanggil terus tanpa halaman).
const fail = (error: string, fields?: Record<string, string>) => ({ ok: false as const, error, fields });
const ok = { ok: true as const, data: undefined };
const id = z.uuid();
const done = (landing = false) => {
  if (landing) revalidateTag(LANDING_TAG, "max");
  refresh();
  return ok;
};

// ---------- Pakej ----------
const packageSchema = z
  .object({
    name: z.string().trim().min(2, "Nama pakej sekurang-kurangnya 2 aksara").max(40, "Nama maksimum 40 aksara"),
    tagline: z.string().trim().max(120, "Penerangan maksimum 120 aksara"),
    priceCents: z.number({ error: "Harga diperlukan" }).int().min(0, "Harga tidak boleh negatif").max(1_000_000, "Harga terlalu tinggi"),
    comparePriceCents: z.number().int().min(0).max(1_000_000).nullable(),
    activeDays: z.number({ error: "Tempoh aktif diperlukan" }).int().min(1, "Minimum 1 hari").max(730, "Maksimum 730 hari"),
    maxGuests: z.number().int().min(1, "Minimum 1 tetamu").max(100_000, "Maksimum 100,000 tetamu").nullable(),
    premiumTemplates: z.boolean(),
    featured: z.boolean(),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0).max(999),
    features: z.array(z.string().trim().max(80, "Setiap ciri maksimum 80 aksara")).max(12, "Maksimum 12 ciri"),
  })
  .superRefine((v, ctx) => {
    if (v.comparePriceCents != null && v.comparePriceCents <= v.priceCents)
      ctx.addIssue({ code: "custom", path: ["comparePriceCents"], message: "Harga asal mesti lebih tinggi daripada harga jualan" });
  });
export type PackageInput = z.input<typeof packageSchema>;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "pakej";

async function uniqueSlug(base: string, exceptId?: string) {
  for (let i = 1; i < 50; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const [hit] = await db
      .select({ id: packages.id })
      .from(packages)
      .where(and(eq(packages.slug, slug), exceptId ? ne(packages.id, exceptId) : undefined));
    if (!hit) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function savePackage(packageId: string | null, input: PackageInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const p = packageSchema.safeParse(input);
  if (!p.success) {
    const fields: Record<string, string> = {};
    for (const i of p.error.issues) fields[String(i.path[0] ?? "")] ??= i.message;
    return fail(p.error.issues[0].message, fields);
  }
  const v = { ...p.data, features: p.data.features.filter(Boolean) };
  if (packageId && !id.safeParse(packageId).success) return fail("Pakej tidak ditemui");

  const saved = await db.transaction(async (tx) => {
    // Hanya satu pakej "Paling Popular"
    if (v.featured) await tx.update(packages).set({ featured: false }).where(packageId ? ne(packages.id, packageId) : undefined);
    if (packageId) {
      const [row] = await tx.update(packages).set({ ...v, updatedAt: new Date() }).where(eq(packages.id, packageId)).returning({ id: packages.id });
      return row;
    }
    const [row] = await tx
      .insert(packages)
      .values({ ...v, slug: await uniqueSlug(slugify(v.name)) })
      .returning({ id: packages.id });
    return row;
  });
  if (!saved) return fail("Pakej tidak ditemui");
  done(true);
  return { ok: true, data: saved };
}

export async function setPackageActive(packageId: string, active: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(packageId).success) return fail("Pakej tidak ditemui");
  if (!active) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(packages).where(and(eq(packages.isActive, true), ne(packages.id, packageId)));
    if (n === 0) return fail("Sekurang-kurangnya satu pakej mesti dijual");
  }
  await db.update(packages).set({ isActive: active, updatedAt: new Date() }).where(eq(packages.id, packageId));
  return done(true);
}

export async function duplicatePackage(packageId: string): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  if (!id.safeParse(packageId).success) return fail("Pakej tidak ditemui");
  const [src] = await db.select().from(packages).where(eq(packages.id, packageId));
  if (!src) return fail("Pakej tidak ditemui");
  const name = `${src.name} (salinan)`.slice(0, 40);
  const [row] = await db
    .insert(packages)
    .values({
      name,
      slug: await uniqueSlug(slugify(name)),
      tagline: src.tagline,
      priceCents: src.priceCents,
      comparePriceCents: src.comparePriceCents,
      activeDays: src.activeDays,
      maxGuests: src.maxGuests,
      premiumTemplates: src.premiumTemplates,
      features: src.features,
      sortOrder: src.sortOrder + 1,
      featured: false,
      isActive: false, // salinan disembunyikan sehingga disemak
    })
    .returning({ id: packages.id });
  done(true);
  return { ok: true, data: row };
}

export async function deletePackage(packageId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(packageId).success) return fail("Pakej tidak ditemui");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(orders).where(eq(orders.packageId, packageId));
  if (n > 0) return fail(`Pakej ini ada ${n} pesanan. Matikan "Dijual" untuk menyembunyikannya.`);
  const [{ left }] = await db.select({ left: sql<number>`count(*)::int` }).from(packages).where(and(eq(packages.isActive, true), ne(packages.id, packageId)));
  if (left === 0) return fail("Sekurang-kurangnya satu pakej mesti dijual");
  await db.delete(packages).where(eq(packages.id, packageId));
  return done(true);
}

// ---------- Pesanan ----------
const OPEN = ["pending", "failed"] as const;

const markPaidSchema = z.object({
  ref: z.string().trim().min(3, "Masukkan rujukan bayaran (sekurang-kurangnya 3 aksara)").max(60, "Rujukan terlalu panjang"),
  note: z.string().trim().max(300, "Catatan maksimum 300 aksara"),
});

// Tandakan dibayar secara manual (cth: tunai / pindahan di luar sistem): kad pelanggan diaktifkan
export async function markOrderPaid(orderId: string, input: z.input<typeof markPaidSchema>): Promise<ActionResult> {
  const me = await requireAdmin();
  const p = markPaidSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  if (!id.safeParse(orderId).success) return fail("Pesanan tidak ditemui");
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!o) return fail("Pesanan tidak ditemui");
  if (!OPEN.includes(o.status as (typeof OPEN)[number])) return fail("Hanya pesanan yang belum dibayar boleh ditandakan dibayar");
  const method = o.paymentMethod === "bank" ? "bank" : "manual";
  const okPaid = await db.transaction((tx) => markPaidAndActivate(tx, o, { ref: p.data.ref, provider: "manual", method, actorId: me.id, note: p.data.note || null }));
  if (!okPaid) return fail("Pesanan ini sudah diproses");
  return done();
}

const reasonSchema = z.string().trim().min(5, "Nyatakan sebab (sekurang-kurangnya 5 aksara)").max(300, "Sebab maksimum 300 aksara");

export async function cancelOrderAdmin(orderId: string, reason: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const r = reasonSchema.safeParse(reason);
  if (!r.success) return fail(r.error.issues[0].message);
  if (!id.safeParse(orderId).success) return fail("Pesanan tidak ditemui");
  const row = await db.transaction(async (tx) => {
    const [x] = await tx
      .update(orders)
      .set({
        status: "cancelled",
        cancelledAt: new Date(),
        updatedAt: new Date(),
        adminNote: sql`concat_ws(E'\n', ${orders.adminNote}, ${`Dibatalkan oleh ${me.name}: ${r.data}`}::text)`,
      })
      .where(and(eq(orders.id, orderId), inArray(orders.status, [...OPEN])))
      .returning({ id: orders.id });
    if (x) await closeOpenAttempts(tx, orderId);
    return x;
  });
  if (!row) return fail("Hanya pesanan yang belum dibayar boleh dibatalkan");
  return done();
}

export async function saveOrderNote(orderId: string, note: string): Promise<ActionResult> {
  await requireAdmin();
  const n = z.string().trim().max(2000, "Nota maksimum 2,000 aksara").safeParse(note);
  if (!n.success) return fail(n.error.issues[0].message);
  if (!id.safeParse(orderId).success) return fail("Pesanan tidak ditemui");
  const [row] = await db.update(orders).set({ adminNote: n.data || null, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning({ id: orders.id });
  if (!row) return fail("Pesanan tidak ditemui");
  return done();
}

// ---------- Pelanggan ----------
export async function setCustomerActive(userId: string, active: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(userId).success) return fail("Pelanggan tidak ditemui");
  const [row] = await db
    .update(users)
    .set({ isActive: active, updatedAt: new Date() })
    .where(and(eq(users.id, userId), eq(users.role, "customer")))
    .returning({ id: users.id });
  if (!row) return fail("Pelanggan tidak ditemui");
  // Akaun disekat: log keluar semua sesi serta-merta
  if (!active) await db.delete(sessions).where(eq(sessions.userId, userId));
  return done();
}

// ---------- Kad ----------
export async function setCardPublished(cardId: string, published: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(cardId).success) return fail("Kad tidak ditemui");
  const [row] = await db.update(cards).set({ isPublished: published, updatedAt: new Date() }).where(eq(cards.id, cardId)).returning({ id: cards.id });
  if (!row) return fail("Kad tidak ditemui");
  return done();
}

// ---------- Ucapan & RSVP ----------
export async function setWishStatusAdmin(wishId: string, status: "shown" | "hidden"): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(wishId).success || !["shown", "hidden"].includes(status)) return fail("Permintaan tidak sah");
  const [row] = await db.update(wishes).set({ status, updatedAt: new Date() }).where(eq(wishes.id, wishId)).returning({ id: wishes.id });
  if (!row) return fail("Ucapan tidak ditemui");
  return done();
}

export async function deleteWish(wishId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(wishId).success) return fail("Ucapan tidak ditemui");
  const [row] = await db.delete(wishes).where(eq(wishes.id, wishId)).returning({ id: wishes.id });
  if (!row) return fail("Ucapan tidak ditemui");
  return done();
}

export async function deleteRsvp(rsvpId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(rsvpId).success) return fail("Respons tidak ditemui");
  const [row] = await db.delete(rsvps).where(eq(rsvps.id, rsvpId)).returning({ id: rsvps.id });
  if (!row) return fail("Respons tidak ditemui");
  return done();
}
