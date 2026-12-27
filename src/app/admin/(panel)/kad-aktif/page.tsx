import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { CardsGrid } from "@/components/admin/cards-grid";
import { PreviewFonts } from "@/components/landing/template-preview";
import { listCardsAdmin } from "@/lib/admin-data";
import { fontsFor } from "@/lib/design-fonts";

export const metadata: Metadata = { title: "Kad Aktif · Ecard Kotakia" };

export default function ActiveCardsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader eyebrow="Pelanggan" title="Kad Aktif" description="Pantau setiap kad jemputan pelanggan: status, RSVP, ucapan dan tarikh majlis." />
      <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-white" />}>
        <CardsData />
      </Suspense>
    </div>
  );
}

async function CardsData() {
  const cards = await listCardsAdmin();
  const fonts = await fontsFor(cards.flatMap((c) => (c.preview ? [c.preview.canvas] : [])));
  const live = cards.filter((c) => c.state === "live");
  const thisWeek = live.filter((c) => c.daysLeft !== null && c.daysLeft >= 0 && c.daysLeft <= 7).length;
  const pax = cards.reduce((a, c) => a + c.pax, 0);
  const wishes = cards.reduce((a, c) => a + c.wishCount, 0);
  return (
    <>
      <PreviewFonts fonts={fonts} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Kad Sedang Aktif" value={String(live.length)} note={`daripada ${cards.length} kad`} />
        <SummaryTile label="Majlis Minggu Ini" value={String(thisWeek)} note="dalam 7 hari akan datang" />
        <SummaryTile label="Tetamu Sahkan Hadir" value={pax.toLocaleString("ms-MY")} note="jumlah orang dari RSVP" />
        <SummaryTile label="Ucapan Tetamu" value={wishes.toLocaleString("ms-MY")} note="semua kad" />
      </div>
      <CardsGrid cards={cards} fonts={fonts} />
    </>
  );
}
