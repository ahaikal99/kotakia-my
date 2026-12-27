"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, Copy, Ellipsis, ExternalLink, Eye, MapPin, MessageSquareHeart, Users } from "lucide-react";
import { Pill, SearchBox, selectCls, type PillTone } from "./card";
import { daysUntil, tarikh, type CardStatus, type InviteCard } from "@/lib/admin-mock-guests";

const statusMeta: Record<CardStatus, { label: string; tone: PillTone }> = {
  live: { label: "Live", tone: "green" },
  unpaid: { label: "Belum bayar", tone: "amber" },
  draft: { label: "Draf", tone: "blue" },
  expired: { label: "Tamat", tone: "stone" },
};

const tabs: ("all" | CardStatus)[] = ["all", "live", "unpaid", "draft", "expired"];

function countdown(iso: string) {
  const d = daysUntil(iso);
  if (d < 0) return { text: "Majlis selesai", tone: "stone" as PillTone };
  if (d === 0) return { text: "Hari ini", tone: "red" as PillTone };
  if (d === 1) return { text: "Esok", tone: "amber" as PillTone };
  if (d <= 7) return { text: `${d} hari lagi`, tone: "amber" as PillTone };
  return { text: `${d} hari lagi`, tone: "gold" as PillTone };
}

export function CardsGrid({ cards }: { cards: InviteCard[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [type, setType] = useState("all");
  const [query, setQuery] = useState("");

  const types = [...new Set(cards.map((c) => c.eventType))];
  const q = query.trim().toLowerCase();
  const filtered = cards
    .filter(
      (c) =>
        (tab === "all" || c.status === tab) &&
        (type === "all" || c.eventType === type) &&
        (!q || [c.title, c.owner, c.slug, c.venue].some((v) => v.toLowerCase().includes(q))),
    )
    // Majlis akan datang dahulu (paling dekat di atas), majlis yang dah selesai di bawah
    .sort((a, b) => {
      const pa = daysUntil(a.eventDate) < 0 ? 1 : 0;
      const pb = daysUntil(b.eventDate) < 0 ? 1 : 0;
      return pa - pb || a.eventDate.localeCompare(b.eventDate);
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1 text-sm">
          {tabs.map((t) => {
            const n = t === "all" ? cards.length : cards.filter((c) => c.status === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                  tab === t ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"
                }`}
              >
                {t === "all" ? "Semua" : statusMeta[t].label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Cari tajuk, pemilik, pautan atau lokasi" />
        <select value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
          <option value="all">Semua jenis majlis</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-medium">Tiada kad ditemui</p>
          <p className="mt-1 text-sm text-muted">Cuba tukar tapisan atau kata carian.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <InviteTile key={c.slug} card={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function InviteTile({ card: c }: { card: InviteCard }) {
  const cd = countdown(c.eventDate);
  const s = statusMeta[c.status];
  const total = c.rsvpYes + c.rsvpNo;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
      {/* Pratonton mini kad */}
      <div className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${c.tone}`}>
        <div className="pattern-diamond absolute inset-0" />
        <div className="relative flex h-32 w-24 flex-col items-center justify-center rounded-md bg-white/80 px-2 text-center shadow-md ring-1 ring-black/5">
          <p className="text-[7px] uppercase tracking-[0.2em] text-muted">{c.eventType}</p>
          <p className="mt-1 font-serif text-sm font-semibold leading-tight">{c.title}</p>
          <p className="mt-1 text-[8px] text-muted">{tarikh(c.eventDate)}</p>
        </div>
        <div className="absolute left-3 top-3">
          <Pill tone={s.tone}>{s.label}</Pill>
        </div>
        <div className="absolute right-3 top-3">
          <Pill tone={cd.tone} dot={false}>
            {cd.text}
          </Pill>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{c.title}</h3>
            <p className="text-xs text-muted">
              {c.owner} · Pakej {c.pkg}
            </p>
          </div>
          <button type="button" aria-label="Pilihan" className="rounded-lg p-1 text-muted hover:bg-cream">
            <Ellipsis className="size-4" />
          </button>
        </div>

        <div className="mt-3 space-y-1 text-xs text-muted">
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" /> {tarikh(c.eventDate)} · {c.template}
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="size-3.5" /> <span className="truncate">{c.venue}</span>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-cream p-3 text-center">
          <Stat icon={<Eye className="size-3.5" />} label="Paparan" value={c.views.toLocaleString("en-MY")} />
          <Stat icon={<Users className="size-3.5" />} label="Hadir" value={String(c.rsvpYes)} />
          <Stat icon={<MessageSquareHeart className="size-3.5" />} label="Ucapan" value={String(c.wishes)} />
        </div>

        {total > 0 && (
          <div className="mt-3">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
              <span className="rounded-l-full bg-gold-600" style={{ width: `${(c.rsvpYes / total) * 100}%` }} />
              <span className="flex-1 rounded-r-full bg-stone-300" />
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              {Math.round((c.rsvpYes / total) * 100)}% hadir · {c.rsvpNo} tidak dapat hadir
            </p>
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link
            href={`/k/${c.slug}`}
            target="_blank"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-xs font-semibold hover:border-gold-300"
          >
            <ExternalLink className="size-3.5" />
            Buka kad
          </Link>
          <button
            type="button"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-xs font-semibold hover:border-gold-300"
          >
            <Copy className="size-3.5" />
            Salin pautan
          </button>
        </div>
        <p className="mt-2 truncate text-center font-mono text-[11px] text-muted">kotakia.my/k/{c.slug}</p>
      </div>
    </article>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="font-serif text-lg font-semibold tabular-nums">{value}</p>
      <p className="flex items-center justify-center gap-1 text-[11px] text-muted">
        {icon}
        {label}
      </p>
    </div>
  );
}
