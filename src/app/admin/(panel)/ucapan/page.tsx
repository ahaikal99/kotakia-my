import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/card";
import { WishesBoard } from "@/components/admin/wishes-board";
import { inviteCards, wishes } from "@/lib/admin-mock-guests";

export const metadata: Metadata = { title: "Ucapan Tetamu · Ecard Kotakia" };

export default function WishesPage() {
  const cards = inviteCards
    .filter((c) => wishes.some((w) => w.card === c.slug))
    .map((c) => ({ slug: c.slug, title: c.title }));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="Pelanggan"
        title="Ucapan Tetamu"
        description="Semak ucapan yang dihantar tetamu. Sembunyikan atau padam ucapan yang tidak sesuai."
      />
      <WishesBoard wishes={wishes} cards={cards} />
    </div>
  );
}
