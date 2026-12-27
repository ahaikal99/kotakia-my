"use server";

import { refresh } from "next/cache";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, orders, packages, payments, templates } from "@/db/schema";
import { requireCustomer } from "./customer";
import { priceWithTax, RESERVED_SLUGS, SLUG_RE } from "./packages";
import { closeOpenAttempts, dummyAllowed, enabledMethods, markPaidAndActivate, newRef } from "./payments";
import { hit } from "./rate-limit";
import { readSettings } from "./settings";
import type { ActionResult } from "./template-actions";

// Semua action menyemak sesi pelanggan & pemilikan pesanan (action boleh dipanggil terus).
const id = z.uuid();
const fail = (error: string) => ({ ok: false as const, error });

const OPEN = ["pending", "failed"] as const;

// Pautan kad: unik merentas kad sedia ada dan pesanan lain yang belum dibatalkan
async function slugTaken(slug: string, exceptOrderId?: string) {
  if (RESERVED_SLUGS.has(slug)) return true;
  const [c] = await db.select({ id: cards.id }).from(cards).where(eq(cards.slug, slug)).limit(1);
  if (c) return true;
  const [o] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.cardSlug, slug), inArray(orders.status, [...OPEN]), exceptOrderId ? ne(orders.id, exceptOrderId) : undefined))
    .limit(1);
  return !!o;
}

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => SLUG_RE.test(v), "Pautan 3–50 aksara: huruf kecil, nombor dan sengkang (cth: majlis-kami)");

export async function checkSlug(slug: string): Promise<ActionResult<{ available: boolean }>> {
  const me = await requireCustomer();
  if (!hit(`slug|${me.id}`, 60, 60 * 1000)) return fail("Terlalu banyak semakan. Cuba sebentar lagi.");
  const p = slugSchema.safeParse(slug);
  if (!p.success) return fail(p.error.issues[0].message);
  return { ok: true, data: { available: !(await slugTaken(p.data)) } };
}

const createSchema = z.object({
  templateId: id,
  packageId: id,
  slug: slugSchema,
  title: z.string().trim().min(3, "Nama majlis sekurang-kurangnya 3 aksara").max(120),
});

export async function createOrder(input: z.input<typeof createSchema>): Promise<ActionResult<{ id: string }>> {
  const me = await requireCustomer();
  if (!hit(`pesanan|${me.id}`, 10, 60 * 60 * 1000)) return fail("Terlalu banyak pesanan dalam masa singkat. Cuba lagi kemudian.");
  const p = createSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const v = p.data;

  const [[tpl], [pkg], settings] = await Promise.all([
    db.select({ id: templates.id, premium: templates.isPremium }).from(templates).where(and(eq(templates.id, v.templateId), eq(templates.status, "published"))),
    db.select().from(packages).where(and(eq(packages.id, v.packageId), eq(packages.isActive, true))),
    readSettings(),
  ]);
  if (!tpl) return fail("Template tidak tersedia");
  if (!pkg) return fail("Pakej tidak tersedia");
  if (tpl.premium && !pkg.premiumTemplates) return fail(`Template premium memerlukan pakej yang lebih tinggi daripada ${pkg.name}`);
  if (await slugTaken(v.slug)) return fail("Pautan ini sudah digunakan. Cuba pautan lain.");

  // Had pesanan terbuka: elak pautan ditempah tanpa dibayar
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(eq(orders.userId, me.id), inArray(orders.status, [...OPEN])));
  if (n >= 5) return fail("Anda ada 5 pesanan belum dibayar. Bayar atau batalkan dahulu.");

  const price = priceWithTax(pkg.priceCents, settings.pesanan.kadarSst);
  const [{ seq }] = await db.execute<{ seq: number }>(sql`select nextval('order_no_seq')::int as seq`);
  const [row] = await db
    .insert(orders)
    .values({
      userId: me.id,
      orderNo: `${settings.pesanan.prefixNoPesanan}${seq}`,
      packageId: pkg.id,
      packageName: pkg.name,
      templateId: tpl.id,
      cardSlug: v.slug,
      cardTitle: v.title,
      subtotalCents: price.subtotal,
      taxRate: price.rate,
      taxCents: price.tax,
      amountCents: price.total,
      status: "pending",
    })
    .returning({ id: orders.id });
  refresh();
  return { ok: true, data: row };
}

async function ownOrder(orderId: string, userId: string) {
  if (!id.safeParse(orderId).success) return null;
  const [o] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return o ?? null;
}

const methodSchema = z.enum(["fpx", "kad", "ewallet", "bank"]);

// Langkah 1 bayaran: pilih kaedah.
// Dalam talian -> ke gerbang (simulasi). Pindahan bank -> menunggu pengesahan pentadbir.
export async function startPayment(orderId: string, method: string): Promise<ActionResult<{ next: "gateway" | "bank" }>> {
  const me = await requireCustomer();
  const m = methodSchema.safeParse(method);
  if (!m.success) return fail("Pilih kaedah pembayaran");
  const settings = await readSettings();
  if (!enabledMethods(settings.pembayaran).includes(m.data))
    return fail(m.data === "bank" ? "Pindahan bank tidak diterima buat masa ini" : "Kaedah ini tidak tersedia. Pilih kaedah lain atau hubungi kami.");
  const o = await ownOrder(orderId, me.id);
  if (!o) return fail("Pesanan tidak ditemui");
  if (!OPEN.includes(o.status as (typeof OPEN)[number])) return fail("Pesanan ini tidak boleh dibayar lagi");
  if (!hit(`bayar|${me.id}`, 20, 10 * 60 * 1000)) return fail("Terlalu banyak percubaan. Cuba lagi sebentar.");

  const provider = m.data === "bank" ? "manual" : "dummy";
  const ok = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(orders)
      .set({ status: "pending", paymentMethod: m.data, paymentProvider: provider, paymentRef: null, updatedAt: new Date() })
      .where(and(eq(orders.id, o.id), inArray(orders.status, [...OPEN])))
      .returning({ id: orders.id });
    if (!row) return false;
    await closeOpenAttempts(tx, o.id);
    await tx.insert(payments).values({ orderId: o.id, kind: "charge", status: "pending", provider, method: m.data, amountCents: o.amountCents });
    return true;
  });
  if (!ok) return fail("Pesanan ini tidak boleh dibayar lagi");
  refresh();
  return { ok: true, data: { next: m.data === "bank" ? "bank" : "gateway" } };
}

// Keputusan dari gerbang simulasi. Bayaran berjaya: pesanan "paid" dan kad dicipta (sekali sahaja).
export async function completeDummyPayment(orderId: string, outcome: "success" | "fail" | "cancel"): Promise<ActionResult<{ status: string }>> {
  const me = await requireCustomer();
  if (!dummyAllowed()) return fail("Mod simulasi dimatikan");
  if (!["success", "fail", "cancel"].includes(outcome)) return fail("Keputusan tidak sah");
  const o = await ownOrder(orderId, me.id);
  if (!o) return fail("Pesanan tidak ditemui");
  if (o.status === "paid") return { ok: true, data: { status: "paid" } };
  if (o.status !== "pending" || o.paymentProvider !== "dummy") return fail("Pesanan ini tidak menunggu bayaran");

  if (outcome === "cancel") {
    // Percubaan ditutup; pesanan kekal menunggu bayaran
    await closeOpenAttempts(db, o.id);
    return { ok: true, data: { status: "pending" } };
  }
  const ref = newRef("SIM");
  if (outcome === "fail") {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .update(orders)
        .set({ status: "failed", paymentRef: ref, updatedAt: new Date() })
        .where(and(eq(orders.id, o.id), eq(orders.status, "pending")))
        .returning({ id: orders.id });
      if (!row) return;
      await tx
        .update(payments)
        .set({ status: "failed", ref, note: "Ditolak oleh gerbang (simulasi)", completedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(payments.orderId, o.id), eq(payments.kind, "charge"), eq(payments.status, "pending")));
    });
    refresh();
    return { ok: true, data: { status: "failed" } };
  }

  const done = await db.transaction((tx) => markPaidAndActivate(tx, o, { ref, provider: "dummy", method: o.paymentMethod }));
  refresh();
  return done ? { ok: true, data: { status: "paid" } } : fail("Pesanan ini tidak menunggu bayaran");
}

export async function cancelOrder(orderId: string): Promise<ActionResult> {
  const me = await requireCustomer();
  const o = await ownOrder(orderId, me.id);
  if (!o) return fail("Pesanan tidak ditemui");
  const row = await db.transaction(async (tx) => {
    const [r] = await tx
      .update(orders)
      .set({ status: "cancelled", cancelledAt: new Date(), updatedAt: new Date() })
      .where(and(eq(orders.id, o.id), inArray(orders.status, [...OPEN])))
      .returning({ id: orders.id });
    if (r) await closeOpenAttempts(tx, o.id);
    return r;
  });
  if (!row) return fail("Hanya pesanan yang belum dibayar boleh dibatalkan");
  refresh();
  return { ok: true, data: undefined };
}
