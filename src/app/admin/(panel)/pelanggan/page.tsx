import type { Metadata } from "next";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { CustomersTable } from "@/components/admin/customers-table";
import { listCustomers } from "@/lib/admin-data";
import { rm2 } from "@/lib/payment-labels";

export const metadata: Metadata = { title: "Senarai Pelanggan · Ecard Kotakia" };

const monthKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit" });

export default function CustomersPage({ searchParams }: PageProps<"/admin/pelanggan">) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Pelanggan"
        title="Senarai Pelanggan"
        description="Semua akaun pelanggan yang mendaftar di Kotakia."
        actions={
          <a href="/admin/pelanggan/pelanggan.csv" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-gold-300">
            <Download className="size-4" /> Eksport CSV
          </a>
        }
      />
      <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white" />}>
        <CustomersData searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CustomersData({ searchParams }: { searchParams: PageProps<"/admin/pelanggan">["searchParams"] }) {
  const [{ cari }, customers] = await Promise.all([searchParams, listCustomers()]);
  const paying = customers.filter((c) => c.spentCents > 0);
  const thisMonth = monthKey.format(new Date());
  const newThisMonth = customers.filter((c) => monthKey.format(c.createdAt) === thisMonth).length;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Pelanggan" value={customers.length.toLocaleString("ms-MY")} note={`${customers.filter((c) => !c.isActive).length} disekat`} />
        <SummaryTile label="Baru Bulan Ini" value={String(newThisMonth)} note="pendaftaran bulan semasa" />
        <SummaryTile label="Pelanggan Berbayar" value={String(paying.length)} note={customers.length ? `${Math.round((paying.length / customers.length) * 100)}% daripada jumlah` : "-"} />
        <SummaryTile label="Purata Perbelanjaan" value={paying.length ? rm2(Math.round(paying.reduce((a, c) => a + c.spentCents, 0) / paying.length)) : "-"} note="pelanggan berbayar" />
      </div>
      <CustomersTable customers={customers} initialQuery={typeof cari === "string" ? cari : ""} />
    </>
  );
}
