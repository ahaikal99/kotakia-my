import type { Metadata } from "next";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { CardsGrid } from "@/components/admin/cards-grid";
import { daysUntil, inviteCards } from "@/lib/admin-mock-guests";

export const metadata: Metadata = { title: "Kad Aktif · Ecard Kotakia" };

export default function ActiveCardsPage() {
  const live = inviteCards.filter((c) => c.status === "live");
  const thisWeek = live.filter((c) => {
    const d = daysUntil(c.eventDate);
    return d >= 0 && d <= 7;
  }).length;
  const views = live.reduce((a, c) => a + c.views, 0);
  const yes = live.reduce((a, c) => a + c.rsvpYes, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Pelanggan"
        title="Kad Aktif"
        description="Pantau setiap kad jemputan pelanggan: paparan, RSVP dan tarikh majlis."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Kad Sedang Live" value={String(live.length)} note={`daripada ${inviteCards.length} kad`} />
        <SummaryTile label="Majlis Minggu Ini" value={String(thisWeek)} note="dalam 7 hari akan datang" />
        <SummaryTile label="Jumlah Paparan" value={views.toLocaleString("en-MY")} note="kad yang sedang live" />
        <SummaryTile label="Tetamu Sahkan Hadir" value={yes.toLocaleString("en-MY")} note="respons RSVP 'Hadir'" />
      </div>

      <CardsGrid cards={inviteCards} />
    </div>
  );
}
