import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { AssetsManager } from "@/components/admin/assets-manager";
import { ASSET_KINDS, assetCounts, listAssets } from "@/lib/library";

export const metadata: Metadata = { title: "Aset & Gambar · Ecard Kotakia" };

export default function AssetsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Studio Design"
        title="Aset & Gambar"
        description="Pustaka hiasan, bingkai dan latar yang boleh digunakan dalam Editor Design."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <AssetsData />
      </Suspense>
    </div>
  );
}

function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

async function AssetsData() {
  const [rows, counts] = await Promise.all([listAssets(), assetCounts()]);
  const used = rows.filter((r) => r.usage > 0).length;
  const top = ASSET_KINDS.map((k) => ({ ...k, n: counts.byKind[k.key] ?? 0 })).sort((a, b) => b.n - a.n)[0];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryTile label="Jumlah Aset" value={String(counts.total)} note="semua jenis" />
        <SummaryTile label="Digunakan" value={String(used)} note="dalam sekurang-kurangnya 1 template" />
        <SummaryTile label="Ruang Storan" value={formatBytes(counts.bytes)} note="saiz fail asal" />
        <SummaryTile
          label="Jenis Terbanyak"
          value={top?.n ? top.label : "—"}
          note="ikut bilangan fail"
        />
      </div>
      <AssetsManager assets={rows} kinds={ASSET_KINDS} />
    </>
  );
}
