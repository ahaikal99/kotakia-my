import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Hourglass, MapPin, MessageCircleHeart, Pencil, UserX, Users } from "lucide-react";
import { Card, CardHeader, Pill } from "@/components/admin/card";
import { StatTile } from "@/components/customer/ui";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";
import { CARD_STATE } from "@/components/customer/card-bits";
import { RsvpTable, SharePanel, WishesManager } from "@/components/customer/card-manage";
import { getMyCard, previewValues } from "@/lib/customer";
import { fontsFor } from "@/lib/design-fonts";
import { fmtEvent } from "@/lib/format";

export const metadata: Metadata = { title: "Butiran Kad" };

export default async function MyCardPage({ params }: PageProps<"/akaun/kad/[id]">) {
  const { id } = await params;
  const card = await getMyCard(id);
  if (!card) notFound();
  const st = CARD_STATE[card.state];
  const fonts = await fontsFor(card.preview ? [card.preview.canvas] : []);
  const d = card.details;

  return (
    <div className="space-y-6">
      <PreviewFonts fonts={fonts} />
      <Link href="/akaun/kad" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Kad Saya
      </Link>

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <div className="mx-auto aspect-[9/16] w-40 shrink-0 overflow-clip rounded-2xl bg-gold-50 shadow-xl ring-1 ring-line shadow-gold-900/10 md:mx-0 md:w-44">
          <TemplatePreview preview={card.preview} thumb={card.thumb} fonts={fonts} sample={previewValues(card.data)} alt={`Kad ${card.title}`} className="size-full" eager />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={st.tone}>{st.label}</Pill>
            <span className="text-xs text-muted">Template: {card.templateName}</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">{card.title}</h1>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0 text-gold-600" /> {fmtEvent(d.startsAt) ?? "Tarikh belum ditetapkan"}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-gold-600" /> {[d.venue?.name, d.venue?.address].filter(Boolean).join(", ") || "Lokasi belum ditetapkan"}
            </li>
          </ul>
          <Link href={`/akaun/kad/${card.id}/sunting`} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
            <Pencil className="size-4" /> Sunting maklumat kad
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        <StatTile icon={Users} tone="emerald" label="Tetamu hadir" value={String(card.pax)} note={`${card.attending} jawapan hadir`} />
        <StatTile icon={UserX} tone="stone" label="Tidak hadir" value={String(card.declined)} />
        <StatTile icon={MessageCircleHeart} label="Ucapan" value={String(card.wishCount)} />
        <StatTile icon={Hourglass} tone="rose" label="Menunggu semakan" value={String(card.pendingWishes)} note="Ucapan baharu" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <Card>
          <CardHeader title="Kongsi kad" subtitle="Hantar kepada tetamu melalui WhatsApp atau media sosial" />
          <SharePanel slug={card.slug} title={card.title} published={card.isPublished} />
        </Card>
        <Card>
          <CardHeader title="Ucapan tetamu" subtitle={d.wishesEnabled ? "Papar atau sembunyikan ucapan pada kad" : "Ucapan dimatikan untuk kad ini"} />
          <WishesManager cardId={card.id} rows={card.wishes} />
        </Card>
      </div>

      <Card>
        <CardHeader title="Senarai RSVP" subtitle={d.rsvp.enabled ? "Jawapan tetamu dari kad anda" : "RSVP dimatikan untuk kad ini"} />
        <RsvpTable rows={card.rsvps} csvHref={`/akaun/kad/${card.id}/rsvp.csv`} />
      </Card>
    </div>
  );
}
