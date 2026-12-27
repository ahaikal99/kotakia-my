"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Check, Copy, ExternalLink, Eye, EyeOff, MapPin, MessageSquareHeart, UserX, Users } from "lucide-react";
import { Pill, SearchBox, selectCls, type PillTone } from "./card";
import { TemplatePreview } from "@/components/landing/template-preview";
import { setCardPublished } from "@/lib/admin-actions";
import type { AdminCard } from "@/lib/admin-data";
import type { CardState } from "@/lib/customer";
import type { FontLike } from "@/lib/font-css";
import { fmtEvent } from "@/lib/format";
import { confirmDialog } from "@/components/ui/dialogs";

const statusMeta: Record<CardState, { label: string; tone: PillTone }> = {
  live: { label: "Aktif", tone: "green" },
  draft: { label: "Tidak diterbitkan", tone: "amber" },
  past: { label: "Majlis berlalu", tone: "blue" },
  expired: { label: "Tamat tempoh", tone: "stone" },
};
const tabs: ("all" | CardState)[] = ["all", "live", "draft", "past", "expired"];

function countdown(d: number | null) {
  if (d === null) return null;
  if (d < 0) return { text: "Majlis selesai", tone: "stone" as PillTone };
  if (d === 0) return { text: "Hari ini", tone: "red" as PillTone };
  if (d === 1) return { text: "Esok", tone: "amber" as PillTone };
  return { text: `${d} hari lagi`, tone: (d <= 7 ? "amber" : "gold") as PillTone };
}

export function CardsGrid({ cards, fonts }: { cards: AdminCard[]; fonts: FontLike[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [type, setType] = useState("all");
  const [query, setQuery] = useState("");

  const types = [...new Set(cards.map((c) => c.categoryName).filter((t): t is string => !!t))].sort();
  const q = query.trim().toLowerCase();
  const filtered = cards
    .filter(
      (c) =>
        (tab === "all" || c.state === tab) &&
        (type === "all" || c.categoryName === type) &&
        (!q || [c.title, c.ownerName, c.ownerEmail, c.slug, c.venue].some((v) => v?.toLowerCase().includes(q))),
    )
    // Majlis akan datang dahulu (paling dekat di atas), kemudian tanpa tarikh, majlis berlalu di bawah
    .sort((a, b) => {
      const rank = (c: AdminCard) => (c.daysLeft === null ? 1 : c.daysLeft < 0 ? 2 : 0);
      return rank(a) - rank(b) || (a.daysLeft ?? 0) - (b.daysLeft ?? 0);
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1 text-sm">
          {tabs.map((t) => {
            const n = t === "all" ? cards.length : cards.filter((c) => c.state === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${tab === t ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"}`}
              >
                {t === "all" ? "Semua" : statusMeta[t].label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Cari tajuk, pemilik, pautan atau lokasi" />
        <select aria-label="Jenis majlis" value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
          <option value="all">Semua jenis majlis</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-medium">{cards.length ? "Tiada kad ditemui" : "Belum ada kad"}</p>
          <p className="mt-1 text-sm text-muted">{cards.length ? "Cuba tukar tapisan atau kata carian." : "Kad dicipta secara automatik selepas pelanggan membayar."}</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <InviteTile key={c.id} card={c} fonts={fonts} />
          ))}
        </div>
      )}
    </div>
  );
}

function InviteTile({ card: c, fonts }: { card: AdminCard; fonts: FontLike[] }) {
  const cd = countdown(c.daysLeft);
  const s = statusMeta[c.state];
  const total = c.attending + c.declined;
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
      <div className="relative flex h-48 items-center justify-center bg-gradient-to-br from-gold-50 to-gold-100">
        <div className="pattern-diamond absolute inset-0" />
        <div className="relative aspect-[9/16] h-40 overflow-clip rounded-md bg-white shadow-md ring-1 ring-black/5">
          <TemplatePreview preview={c.preview} thumb={c.thumb} fonts={fonts} sample={c.values} alt="" className="size-full" />
        </div>
        <div className="absolute left-3 top-3">
          <Pill tone={s.tone}>{s.label}</Pill>
        </div>
        {cd && (
          <div className="absolute right-3 top-3">
            <Pill tone={cd.tone} dot={false}>
              {cd.text}
            </Pill>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{c.title}</h3>
          <p className="truncate text-xs text-muted">
            {c.ownerName}
            {c.packageName && ` · Pakej ${c.packageName}`}
          </p>
        </div>

        <div className="mt-3 space-y-1 text-xs text-muted">
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" /> {fmtEvent(c.eventAt) ?? "Tarikh belum ditetapkan"} · {c.templateName}
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{c.venue || "Lokasi belum diisi"}</span>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-cream p-3 text-center">
          <Stat icon={<Users className="size-3.5" />} label="Hadir" value={String(c.pax)} />
          <Stat icon={<UserX className="size-3.5" />} label="Tidak" value={String(c.declined)} />
          <Stat icon={<MessageSquareHeart className="size-3.5" />} label="Ucapan" value={String(c.wishCount)} />
        </div>

        {total > 0 && (
          <div className="mt-3">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
              <span className="rounded-l-full bg-gold-600" style={{ width: `${(c.attending / total) * 100}%` }} />
              <span className="flex-1 rounded-r-full bg-stone-300" />
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              {Math.round((c.attending / total) * 100)}% respons hadir · {c.declined} tidak dapat hadir
            </p>
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-4">
          {c.isPublished && (
            <a href={`/k/${c.slug}`} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-xs font-semibold hover:border-gold-300">
              <ExternalLink className="size-3.5" /> Buka kad
            </a>
          )}
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(`${location.origin}/k/${c.slug}`);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-xs font-semibold hover:border-gold-300"
          >
            {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            {copied ? "Disalin" : "Salin pautan"}
          </button>
          <button
            type="button"
            disabled={pending}
            title={c.isPublished ? "Nyahterbit: tetamu tidak boleh membuka kad" : "Terbitkan kad"}
            onClick={async () => {
              if (
                c.isPublished &&
                !(await confirmDialog({ title: `Nyahterbit "${c.title}"?`, message: "Tetamu tidak lagi boleh membuka kad ini.", confirmLabel: "Nyahterbit", danger: true }))
              )
                return;
              start(async () => {
                setError(null);
                const r = await setCardPublished(c.id, !c.isPublished);
                if (!r.ok) setError(r.error);
              });
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold disabled:opacity-50 ${
              c.isPublished ? "border-line text-red-600 hover:border-red-200" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            }`}
          >
            {c.isPublished ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {c.isPublished ? "Nyahterbit" : "Terbitkan"}
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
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
