import type { Metadata } from "next";
import { Download, UserPlus } from "lucide-react";
import { Button, PageHeader, SummaryTile } from "@/components/admin/card";
import { CustomersTable } from "@/components/admin/customers-table";
import { orders, rm } from "@/lib/admin-mock";
import { customers, inviteCards } from "@/lib/admin-mock-guests";

export const metadata: Metadata = { title: "Senarai Pelanggan · Ecard Kotakia" };

export default function CustomersPage() {
  const paying = customers.filter((c) => c.spent > 0);
  const newThisMonth = customers.filter((c) => c.joined.startsWith("2026-12")).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Pelanggan"
        title="Senarai Pelanggan"
        description="Semua akaun pelanggan yang mendaftar di Kotakia."
        actions={
          <>
            <Button variant="outline">
              <Download className="size-4" />
              Eksport
            </Button>
            <Button>
              <UserPlus className="size-4 text-gold-400" />
              Tambah Pelanggan
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Pelanggan" value={String(customers.length)} note="semua akaun" />
        <SummaryTile label="Baru Bulan Ini" value={String(newThisMonth)} note="Disember 2026" />
        <SummaryTile label="Pelanggan Berbayar" value={String(paying.length)} note={`${Math.round((paying.length / customers.length) * 100)}% daripada jumlah`} />
        <SummaryTile
          label="Purata Perbelanjaan"
          value={rm(Math.round(paying.reduce((a, c) => a + c.spent, 0) / paying.length))}
          note="pelanggan berbayar"
        />
      </div>

      <CustomersTable customers={customers} cards={inviteCards} orders={orders} />
    </div>
  );
}
