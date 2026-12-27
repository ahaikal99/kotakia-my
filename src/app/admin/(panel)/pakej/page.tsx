import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { PlansManager } from "@/components/admin/plans-manager";
import { listPackagesAdmin } from "@/lib/admin-data";
import { rm2 } from "@/lib/payment-labels";

export const metadata: Metadata = { title: "Pakej & Harga · Ecard Kotakia" };

export default function PlansPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader eyebrow="Jualan" title="Pakej & Harga" description="Tetapkan pakej yang pelanggan boleh beli: harga, tempoh aktif kad, had tetamu dan ciri." />
      <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white" />}>
        <PlansData />
      </Suspense>
    </div>
  );
}

async function PlansData() {
  const plans = await listPackagesAdmin();
  const sold = plans.reduce((a, p) => a + p.sold, 0);
  const revenue = plans.reduce((a, p) => a + p.revenue, 0);
  const top = [...plans].sort((a, b) => b.sold - a.sold)[0];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Pakej dijual" value={String(plans.filter((p) => p.isActive).length)} note={`daripada ${plans.length} pakej`} />
        <SummaryTile label="Jumlah terjual" value={sold.toLocaleString("ms-MY")} note={`${rm2(revenue)} hasil (pesanan dibayar)`} />
        <SummaryTile label="Paling laris" value={top && top.sold > 0 ? top.name : "-"} note={top && top.sold > 0 ? `${top.sold} pesanan dibayar` : "Belum ada jualan"} />
      </div>
      <PlansManager plans={plans} />
    </>
  );
}
