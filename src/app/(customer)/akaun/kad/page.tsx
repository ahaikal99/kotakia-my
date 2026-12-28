import type { Metadata } from "next";
import { PageHeader } from "@/components/customer/ui";
import { PreviewFonts } from "@/components/landing/template-preview";
import { CardTile, EmptyCards } from "@/components/customer/card-bits";
import Link from "next/link";
import { listMyCards, previewValues } from "@/lib/customer";
import { fontsFor } from "@/lib/design-fonts";

export const metadata: Metadata = { title: "Kad Saya" };

export default async function MyCardsPage() {
  const cards = await listMyCards();
  const fonts = await fontsFor(cards.flatMap((c) => (c.preview ? [c.preview.canvas] : [])));
  return (
    <div className="space-y-6">
      <PreviewFonts fonts={fonts} />
      <PageHeader
        eyebrow="Akaun saya"
        title="Kad Saya"
        description="Semua kad jemputan anda. Tekan kad untuk lihat RSVP, ucapan dan pautan kongsi."
        actions={
          cards.length > 0 ? (
            <Link href="/akaun/tempah" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
              + Tempah kad baharu
            </Link>
          ) : undefined
        }
      />
      {cards.length === 0 ? (
        <EmptyCards />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {cards.map((c) => (
            <CardTile key={c.id} card={c} fonts={fonts} values={previewValues(c.data)} />
          ))}
        </div>
      )}
    </div>
  );
}
