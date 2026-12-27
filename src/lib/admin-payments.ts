import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { q } from "@/db/sql";
import { db } from "@/db";
import { cards, orders, payments, users } from "@/db/schema";
import { requireAdmin } from "./auth";
import { dummyAllowed } from "./payments";


// Senarai transaksi terkini (bayaran & pulangan) untuk menu Pembayaran
export async function listPayments(limit = 1000) {
  await requireAdmin();
  return db
    .select({
      id: payments.id,
      kind: payments.kind,
      status: payments.status,
      provider: payments.provider,
      method: payments.method,
      amountCents: payments.amountCents,
      ref: payments.ref,
      note: payments.note,
      createdAt: payments.createdAt,
      completedAt: payments.completedAt,
      orderId: orders.id,
      orderNo: orders.orderNo,
      orderStatus: orders.status,
      cardTitle: orders.cardTitle,
      packageName: orders.packageName,
      customerName: users.name,
      customerEmail: users.email,
      actorName: sql<string | null>`(select u.name from ${users} u where u.id = ${q(payments.actorId)})`,
      cardId: sql<string | null>`(select ${cards.id} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1)`,
      cardPublished: sql<boolean | null>`(select ${cards.isPublished} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1)`,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .innerJoin(users, eq(users.id, orders.userId))
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}
export type PaymentRow = Awaited<ReturnType<typeof listPayments>>[number];

// Pindahan bank yang menunggu pengesahan pentadbir
export async function listAwaitingBank() {
  await requireAdmin();
  return db
    .select({
      orderId: orders.id,
      orderNo: orders.orderNo,
      cardTitle: orders.cardTitle,
      packageName: orders.packageName,
      amountCents: orders.amountCents,
      customerName: users.name,
      customerEmail: users.email,
      customerPhone: users.phone,
      createdAt: orders.createdAt,
      requestedAt: sql<Date>`coalesce((select max(${payments.createdAt}) from ${payments} where ${payments.orderId} = ${q(orders.id)} and ${payments.status} = 'pending'), ${orders.updatedAt})`.mapWith(orders.updatedAt),
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(and(eq(orders.status, "pending"), eq(orders.paymentMethod, "bank")))
    .orderBy(orders.updatedAt);
}
export type AwaitingRow = Awaited<ReturnType<typeof listAwaitingBank>>[number];

// Ringkasan bulan semasa (waktu Malaysia) berbanding bulan lepas
export async function paymentStats() {
  await requireAdmin();
  const tz = sql.raw(`'Asia/Kuala_Lumpur'`);
  const month = sql`date_trunc('month', now() at time zone ${tz})`;
  const at = sql`(${payments.completedAt} at time zone ${tz})`;
  const [r] = await db
    .select({
      gross: sql<number>`coalesce(sum(${payments.amountCents}) filter (where ${payments.kind} = 'charge' and ${payments.status} = 'success' and ${at} >= ${month}), 0)::int`,
      refunds: sql<number>`coalesce(sum(${payments.amountCents}) filter (where ${payments.kind} = 'refund' and ${payments.status} = 'success' and ${at} >= ${month}), 0)::int`,
      success: sql<number>`count(*) filter (where ${payments.kind} = 'charge' and ${payments.status} = 'success' and ${at} >= ${month})::int`,
      failed: sql<number>`count(*) filter (where ${payments.kind} = 'charge' and ${payments.status} = 'failed' and ${at} >= ${month})::int`,
      refundCount: sql<number>`count(*) filter (where ${payments.kind} = 'refund' and ${payments.status} = 'success' and ${at} >= ${month})::int`,
      prevNet: sql<number>`coalesce(sum(case when ${payments.kind} = 'charge' then ${payments.amountCents} else -${payments.amountCents} end) filter (where ${payments.status} = 'success' and ${at} >= ${month} - interval '1 month' and ${at} < ${month}), 0)::int`,
    })
    .from(payments);
  const [w] = await db
    .select({ n: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${orders.amountCents}), 0)::int` })
    .from(orders)
    .where(and(eq(orders.status, "pending"), eq(orders.paymentMethod, "bank")));
  const attempts = r.success + r.failed;
  return {
    ...r,
    net: r.gross - r.refunds,
    successRate: attempts ? Math.round((r.success / attempts) * 100) : null,
    awaiting: w.n,
    awaitingSum: w.sum,
    mode: dummyAllowed() ? ("dummy" as const) : ("live" as const),
  };
}
export type PaymentStats = Awaited<ReturnType<typeof paymentStats>>;
