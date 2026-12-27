import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/card";
import { RsvpBoard } from "@/components/admin/rsvp-board";
import { listRsvpsAdmin } from "@/lib/admin-data";

export const metadata: Metadata = { title: "RSVP · Ecard Kotakia" };

export default function RsvpPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader eyebrow="Pelanggan" title="RSVP" description="Respons kehadiran tetamu dari semua kad jemputan." />
      <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white" />}>
        <RsvpData />
      </Suspense>
    </div>
  );
}

async function RsvpData() {
  return <RsvpBoard rsvps={await listRsvpsAdmin()} />;
}
