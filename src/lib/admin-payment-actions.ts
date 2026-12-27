"use server";

import { refresh } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, orders, payments } from "@/db/schema";
import { requireAdmin } from "./auth";
import { markPaidAndActivate, newRef } from "./payments";
import type { ActionResult } from "./template-actions";

// Setiap action menyemak sesi pentadbir (action boleh dipanggil terus tanpa halaman).
const fail = (error: string) => ({ ok: false as const, error });
const id = z.uuid();

async function loadOrder(orderId: string) {
  if (!id.safeParse(orderId).success) return null;
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  return o ?? null;
}

const confirmSchema = z.object({
  ref: z.string().trim().min(3, "Masukkan rujukan transaksi bank (sekurang-kurangnya 3 aksara)").max(60, "Rujukan terlalu panjang"),
  note: z.string().trim().max(300, "Catatan maksimum 300 aksara"),
});

// Sahkan pindahan bank diterima: pesanan "paid" dan kad pelanggan diaktifkan
export async function confirmBankPayment(orderId: string, input: z.input<typeof confirmSchema>): Promise<ActionResult> {
  const me = await requireAdmin();
  const p = confirmSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const o = await loadOrder(orderId);
  if (!o) return fail("Pesanan tidak ditemui");
  if (o.status !== "pending" || o.paymentMethod !== "bank") return fail("Pesanan ini tidak lagi menunggu pengesahan pindahan bank");
  const done = await db.transaction((tx) =>
    markPaidAndActivate(tx, o, { ref: p.data.ref, provider: "manual", method: "bank", actorId: me.id, note: p.data.note || null }),
  );
  if (!done) return fail("Pesanan ini sudah diproses");
  refresh();
  return { ok: true, data: undefined };
}

const reasonSchema = z.string().trim().min(5, "Nyatakan sebab (sekurang-kurangnya 5 aksara)").max(300, "Sebab maksimum 300 aksara");

// Tolak pindahan bank (cth: wang tidak diterima). Pelanggan boleh cuba bayar semula.
export async function rejectBankPayment(orderId: string, reason: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const r = reasonSchema.safeParse(reason);
  if (!r.success) return fail(r.error.issues[0].message);
  const o = await loadOrder(orderId);
  if (!o) return fail("Pesanan tidak ditemui");
  const ok = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(orders)
      .set({ status: "failed", updatedAt: new Date() })
      .where(and(eq(orders.id, o.id), eq(orders.status, "pending"), eq(orders.paymentMethod, "bank")))
      .returning({ id: orders.id });
    if (!row) return false;
    const now = new Date();
    const [att] = await tx
      .update(payments)
      .set({ status: "failed", note: r.data, actorId: me.id, completedAt: now, updatedAt: now })
      .where(and(eq(payments.orderId, o.id), eq(payments.kind, "charge"), eq(payments.status, "pending")))
      .returning({ id: payments.id });
    if (!att)
      await tx.insert(payments).values({ orderId: o.id, kind: "charge", status: "failed", provider: "manual", method: "bank", amountCents: o.amountCents, note: r.data, actorId: me.id, completedAt: now });
    return true;
  });
  if (!ok) return fail("Pesanan ini tidak lagi menunggu pengesahan pindahan bank");
  refresh();
  return { ok: true, data: undefined };
}

const refundSchema = z.object({ reason: reasonSchema, unpublish: z.boolean() });

// Pulangan penuh. Wang sebenar perlu dipulangkan melalui bank / gerbang; di sini direkodkan sahaja.
export async function refundOrder(orderId: string, input: z.input<typeof refundSchema>): Promise<ActionResult> {
  const me = await requireAdmin();
  const p = refundSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const o = await loadOrder(orderId);
  if (!o) return fail("Pesanan tidak ditemui");
  const ok = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(orders)
      .set({ status: "refunded", updatedAt: new Date() })
      .where(and(eq(orders.id, o.id), eq(orders.status, "paid")))
      .returning({ id: orders.id });
    if (!row) return false;
    await tx.insert(payments).values({
      orderId: o.id,
      kind: "refund",
      status: "success",
      provider: o.paymentProvider ?? "manual",
      method: o.paymentMethod,
      amountCents: o.amountCents,
      ref: newRef("RFD"),
      note: p.data.reason,
      actorId: me.id,
      completedAt: new Date(),
    });
    if (p.data.unpublish) await tx.update(cards).set({ isPublished: false, updatedAt: new Date() }).where(eq(cards.orderId, o.id));
    return true;
  });
  if (!ok) return fail("Hanya pesanan yang sudah dibayar boleh dipulangkan");
  refresh();
  return { ok: true, data: undefined };
}
