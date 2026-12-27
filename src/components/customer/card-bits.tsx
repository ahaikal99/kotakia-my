import Link from "next/link";
import { CalendarDays, ChevronRight, MessageCircleHeart, Users } from "lucide-react";
import { Pill, type PillTone } from "@/components/admin/card";
import { TemplatePreview } from "@/components/landing/template-preview";
import type { FontLike } from "@/lib/font-css";
import type { CardState, MyCard } from "@/lib/customer";
import { fmtEvent } from "@/lib/format";

export const CARD_STATE: Record<CardState, { label: string; tone: PillTone }> = {
  draft: { label: "Belum diterbitkan", tone: "amber" },
  live: { label: "Aktif", tone: "green" },
  past: { label: "Majlis telah berlalu", tone: "blue" },
  expired: { label: "Tamat tempoh", tone: "stone" },
};

export function Countdown({ days }: { days: number | null }) {
  if (days === null || days < 0) return null;
  return (
    <span className="rounded-full bg-gold-50 px-2.5 py-1 text-xs font-semibold text-gold-800 ring-1 ring-gold-100">
      {days === 0 ? "Hari ini!" : `${days} hari lagi`}
    </span>
  );
}

export function CardTile({ card, fonts, values }: { card: MyCard; fonts: FontLike[]; values: Record<string, string> }) {
  const st = CARD_STATE[card.state];
  return (
    <Link href={`/akaun/kad/${card.id}`} className="group flex min-w-0 gap-4 rounded-2xl border border-line bg-white p-4 transition hover:border-gold-300 hover:shadow-lg hover:shadow-gold-900/5">
      <div className="aspect-[9/16] w-24 shrink-0 overflow-clip rounded-xl bg-gold-50 ring-1 ring-line sm:w-28">
        <TemplatePreview preview={card.preview} thumb={card.thumb} fonts={fonts} sample={values} alt="" className="size-full" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={st.tone}>{st.label}</Pill>
          {card.state === "live" && <Countdown days={card.daysLeft} />}
        </div>
        <h3 className="mt-2.5 truncate font-serif text-2xl font-semibold">{card.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <CalendarDays className="size-4 shrink-0" />
          <span className="truncate">{fmtEvent(card.startsAt) ?? "Tarikh belum ditetapkan"}</span>
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="flex gap-4 text-sm">
            <span className="flex items-center gap-1.5" title="Tetamu hadir">
              <Users className="size-4 text-emerald-600" /> <b>{card.pax}</b> <span className="text-muted">hadir</span>
            </span>
            <span className="flex items-center gap-1.5" title="Ucapan">
              <MessageCircleHeart className="size-4 text-gold-600" /> <b>{card.wishes}</b>
              {card.pendingWishes > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">{card.pendingWishes} baharu</span>}
            </span>
          </div>
          <ChevronRight className="size-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-gold-700" />
        </div>
      </div>
    </Link>
  );
}

export function EmptyCards({ orderHref }: { orderHref: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-gold-300 bg-white px-6 py-14 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gold-50 text-gold-600 ring-1 ring-gold-100">
        <MessageCircleHeart className="size-6" />
      </span>
      <h2 className="mt-5 font-serif text-3xl font-semibold">Belum ada kad jemputan</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        Pilih template dan pakej yang sesuai. Selepas tempahan disahkan, kad anda akan muncul di sini dan boleh terus dikongsi.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/#template" className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-ink-soft">
          Lihat template
        </Link>
        <a href={orderHref} className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold hover:border-gold-300">
          Tempah kad
        </a>
      </div>
    </div>
  );
}
