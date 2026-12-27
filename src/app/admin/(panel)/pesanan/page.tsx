import type { Metadata } from "next";
import { Download, Plus } from "lucide-react";
import { Button, PageHeader } from "@/components/admin/card";
import { OrdersTable } from "@/components/admin/orders-table";
import { orderTotal, orders, rm } from "@/lib/admin-mock";

export const metadata: Metadata = { title: "Pesanan · Ecard Kotakia" };

export default function OrdersPage() {
  const paid = orders.filter((o) => o.status === "paid");
  const pending = orders.filter((o) => o.status === "pending");
  const summary = [
    { label: "Jumlah Pesanan", value: String(orders.length), note: "Disember 2026" },
    { label: "Hasil Diterima", value: rm(paid.reduce((a, o) => a + orderTotal(o), 0)), note: `${paid.length} pesanan dibayar` },
    { label: "Menunggu Bayaran", value: String(pending.length), note: rm(pending.reduce((a, o) => a + orderTotal(o), 0)) + " belum diterima" },
    { label: "Purata Nilai Pesanan", value: rm(Math.round(paid.reduce((a, o) => a + orderTotal(o), 0) / paid.length)), note: "pesanan dibayar sahaja" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Jualan"
        title="Pesanan"
        description="Semak bayaran, status dan kad jemputan setiap pelanggan."
        actions={
          <>
            <Button variant="outline">
              <Download className="size-4" />
              Eksport CSV
            </Button>
            <Button>
              <Plus className="size-4 text-gold-400" />
              Pesanan Manual
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-white p-5">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1.5 font-serif text-3xl font-semibold">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.note}</p>
          </div>
        ))}
      </div>

      <OrdersTable orders={orders} />
    </div>
  );
}
