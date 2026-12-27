import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/card";
import { WishesBoard } from "@/components/admin/wishes-board";
import { listWishesAdmin } from "@/lib/admin-data";

export const metadata: Metadata = { title: "Ucapan Tetamu · Ecard Kotakia" };

export default function WishesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader eyebrow="Pelanggan" title="Ucapan Tetamu" description="Semak ucapan yang dihantar tetamu. Sembunyikan atau padam ucapan yang tidak sesuai." />
      <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white" />}>
        <WishesData />
      </Suspense>
    </div>
  );
}

async function WishesData() {
  return <WishesBoard wishes={await listWishesAdmin()} />;
}
