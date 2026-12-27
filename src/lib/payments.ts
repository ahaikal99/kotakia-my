import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { cards, orders, payments } from "@/db/schema";
import { cardDetailsSchema } from "./card-schema";
import type { Settings } from "./settings-schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Order = typeof orders.$inferSelect;

// Bayaran simulasi hanya dibenarkan jika PAYMENT_MODE bukan "live".
export const dummyAllowed = () => (process.env.PAYMENT_MODE ?? "dummy") !== "live";

export const ONLINE_METHODS = ["fpx", "kad", "ewallet"] as const;
export type PayMethod = (typeof ONLINE_METHODS)[number] | "bank";

// Kaedah yang dibenarkan untuk pelanggan, mengikut Tetapan > Pembayaran.
// Kaedah dalam talian hanya tersedia bila gerbang (simulasi) dibenarkan.
export function enabledMethods(s: Settings["pembayaran"]): PayMethod[] {
  const out: PayMethod[] = dummyAllowed() ? ONLINE_METHODS.filter((m) => s[m]) : [];
  if (s.pindahanBank) out.push("bank");
  return out;
}

export const newRef = (prefix: string) => `${prefix}-${randomBytes(5).toString("hex").toUpperCase()}`;

// Tutup percubaan bayaran yang masih terbuka bagi pesanan (cth: pelanggan tukar kaedah)
export async function closeOpenAttempts(tx: Tx | typeof db, orderId: string, status: "cancelled" | "failed" = "cancelled") {
  await tx
    .update(payments)
    .set({ status, completedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(payments.orderId, orderId), eq(payments.kind, "charge"), eq(payments.status, "pending")));
}

// Tandakan pesanan dibayar & cipta kad (sekali sahaja). Dipanggil dalam transaksi.
// Pulang false jika pesanan bukan lagi pending/failed (permintaan serentak atau sudah diproses).
export async function markPaidAndActivate(
  tx: Tx,
  o: Order,
  p: { ref: string; provider: string; method: string | null; actorId?: string | null; note?: string | null },
) {
  const now = new Date();
  const [paid] = await tx
    .update(orders)
    .set({ status: "paid", paidAt: now, paymentRef: p.ref, paymentProvider: p.provider, paymentMethod: p.method, updatedAt: now })
    .where(and(eq(orders.id, o.id), inArray(orders.status, ["pending", "failed"])))
    .returning({ id: orders.id });
  if (!paid) return false;

  // Rekod transaksi: guna percubaan terbuka jika ada, jika tidak cipta baharu
  const [open] = await tx
    .update(payments)
    .set({ status: "success", ref: p.ref, provider: p.provider, method: p.method, actorId: p.actorId ?? null, note: p.note ?? null, completedAt: now, updatedAt: now })
    .where(and(eq(payments.orderId, o.id), eq(payments.kind, "charge"), eq(payments.status, "pending")))
    .returning({ id: payments.id });
  if (!open) {
    await tx.insert(payments).values({
      orderId: o.id,
      kind: "charge",
      status: "success",
      provider: p.provider,
      method: p.method,
      amountCents: o.amountCents,
      ref: p.ref,
      note: p.note ?? null,
      actorId: p.actorId ?? null,
      completedAt: now,
    });
  }

  const [already] = await tx.select({ id: cards.id }).from(cards).where(eq(cards.orderId, o.id));
  if (already || !o.templateId) return true;
  // Pautan mungkin telah diambil (jarang): tambah akhiran rawak
  let slug = o.cardSlug ?? `kad-${randomBytes(3).toString("hex")}`;
  const [clash] = await tx.select({ id: cards.id }).from(cards).where(eq(cards.slug, slug));
  if (clash) slug = `${slug.slice(0, 43)}-${randomBytes(3).toString("hex")}`;
  await tx.insert(cards).values({
    userId: o.userId,
    templateId: o.templateId,
    orderId: o.id,
    slug,
    data: {},
    details: cardDetailsSchema.parse({ title: o.cardTitle ?? "" }),
    isPublished: true,
  });
  return true;
}
