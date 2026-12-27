import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/card";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { listCategoriesWithCounts } from "@/lib/library";

export const metadata: Metadata = { title: "Kategori · Ecard Kotakia" };

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="Studio Design"
        title="Kategori"
        description="Kumpulkan template ikut jenis majlis. Susunan di sini ialah susunan yang pelanggan lihat."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CategoriesData />
      </Suspense>
    </div>
  );
}

async function CategoriesData() {
  const rows = await listCategoriesWithCounts();
  return <CategoriesManager categories={rows} />;
}
