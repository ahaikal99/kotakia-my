import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/card";
import { SongsManager } from "@/components/admin/songs-manager";
import { listSongs } from "@/lib/songs";

export const metadata: Metadata = { title: "Lagu · Ecard Kotakia" };

export default function SongsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Studio Design"
        title="Lagu"
        description="Lagu latar untuk kad digital. Lagu dimainkan bila tetamu menekan “Buka Kad”, dan tetamu boleh matikan muzik bila-bila masa."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <SongsData />
      </Suspense>
    </div>
  );
}

async function SongsData() {
  return <SongsManager songs={await listSongs()} />;
}
