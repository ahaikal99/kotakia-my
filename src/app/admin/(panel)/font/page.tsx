import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/card";
import { FontsManager } from "@/components/admin/fonts-manager";
import { FONT_GROUPS, listFonts } from "@/lib/library";

export const metadata: Metadata = { title: "Font · Ecard Kotakia" };

export default function FontsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Studio Design"
        title="Font"
        description="Font yang aktif akan muncul dalam pilihan font Editor Design. Tambah dari Google Fonts atau muat naik fail sendiri."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <FontsData />
      </Suspense>
    </div>
  );
}

async function FontsData() {
  const fonts = await listFonts();
  return <FontsManager fonts={fonts} groups={[...FONT_GROUPS]} />;
}
