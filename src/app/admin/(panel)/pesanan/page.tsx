import type { Metadata } from "next";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { OrdersTable } from "@/components/admin/orders-table";
import { listOrders } from "@/lib/admin-data";
import { rm2 } from "@/lib/payment-labels";

export const metadata: Metadata = { title: "Pesanan · Ecard Kotakia" };

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Jualan"
        title="Pesanan"
        description="Semak bayaran, status dan kad jemputan setiap pelanggan."
        actions={
          <a href="/admin/pesanan/pesanan.csv" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-gold-300">
            <Download className="size-4" /> Eksport CSV
          </a>
        }
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-white" />}>
        <OrdersData />
      </Suspense>
    </div>
  );
}

async function OrdersData() {
  const orders = await listOrders();
  const paid = orders.filter((o) => o.status === "paid");
  const pending = orders.filter((o) => o.status === "pending");
  const revenue = paid.reduce((a, o) => a + o.amountCents, 0);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Pesanan" value={orders.length.toLocaleString("ms-MY")} note="semua masa" />
        <SummaryTile label="Hasil Diterima" value={rm2(revenue)} note={`${paid.length} pesanan dibayar`} />
        <SummaryTile label="Menunggu Bayaran" value={pending.length.toLocaleString("ms-MY")} note={`${rm2(pending.reduce((a, o) => a + o.amountCents, 0))} belum diterima`} />
        <SummaryTile label="Purata Nilai Pesanan" value={paid.length ? rm2(Math.round(revenue / paid.length)) : "-"} note="pesanan dibayar sahaja" />
      </div>
      <OrdersTable orders={orders} />
    </>
  );
}
