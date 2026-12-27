import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/card";
import { RsvpBoard } from "@/components/admin/rsvp-board";
import { inviteCards, rsvps } from "@/lib/admin-mock-guests";

export const metadata: Metadata = { title: "RSVP · Ecard Kotakia" };

export default function RsvpPage() {
  const cards = inviteCards
    .filter((c) => rsvps.some((r) => r.card === c.slug))
    .map((c) => ({ slug: c.slug, title: c.title }));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Pelanggan"
        title="RSVP"
        description="Respons kehadiran tetamu dari semua kad jemputan."
      />
      <RsvpBoard rsvps={rsvps} cards={cards} />
    </div>
  );
}
