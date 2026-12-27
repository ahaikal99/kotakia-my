"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { Check, Copy, Download, Eye, EyeOff, Search, Send, UserRound } from "lucide-react";
import { Pill } from "@/components/admin/card";
import { setWishStatus } from "@/lib/customer-actions";
import { fmtDateTime } from "@/lib/format";
import { promptDialog } from "@/components/ui/dialogs";

const noop = () => () => {};
const useOrigin = () => useSyncExternalStore(noop, () => location.origin, () => "");

function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          await promptDialog({ title: "Salin pautan ini", message: "Salinan automatik tidak disokong pelayar ini. Pilih dan salin pautan di bawah.", defaultValue: text, confirmLabel: "Siap", cancelLabel: "Tutup" });
        }
      }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-semibold transition hover:border-gold-300"
    >
      {done ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
      {done ? "Disalin" : label}
    </button>
  );
}

// Pautan kad + pautan khas dengan nama tetamu (?untuk=)
export function SharePanel({ slug, title, published }: { slug: string; title: string; published: boolean }) {
  const origin = useOrigin();
  const [guest, setGuest] = useState("");
  const base = `${origin}/k/${slug}`;
  const personal = guest.trim() ? `${base}?untuk=${encodeURIComponent(guest.trim().slice(0, 60))}` : base;
  const message = `Assalamualaikum${guest.trim() ? ` ${guest.trim()}` : ""}. Dengan segala hormatnya, kami menjemput anda ke ${title}. Buka kad jemputan di sini: ${personal}`;

  return (
    <div className="space-y-5">
      {!published && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Kad ini belum diterbitkan. Pautan akan berfungsi selepas tempahan anda disahkan oleh pihak Kotakia.
        </p>
      )}
      <div>
        <p className="mb-1.5 text-sm font-medium">Pautan kad</p>
        <div className="flex gap-2">
          <input readOnly value={base} aria-label="Pautan kad" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3.5 py-2.5 font-mono text-sm" />
          <CopyButton text={base} />
        </div>
      </div>
      <div className="rounded-2xl bg-cream p-4">
        <label htmlFor="guest-name" className="flex items-center gap-2 text-sm font-medium">
          <UserRound className="size-4 text-gold-600" /> Pautan khas dengan nama tetamu
        </label>
        <p className="mt-1 text-xs text-muted">Nama tetamu dipaparkan pada sampul kad, selepas perkataan &quot;Kepada&quot;.</p>
        <input
          id="guest-name"
          value={guest}
          maxLength={60}
          onChange={(e) => setGuest(e.target.value)}
          placeholder="Nama tetamu"
          className="mt-3 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-gold-400 focus:ring-4 focus:ring-gold-100"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton text={personal} label="Salin pautan" />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f9d55] px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#188a4a]"
          >
            <Send className="size-4" /> Hantar melalui WhatsApp
          </a>
          <a href={personal} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gold-700 hover:bg-white">
            <Eye className="size-4" /> Lihat kad
          </a>
        </div>
      </div>
    </div>
  );
}

type Rsvp = { id: string; name: string; phone: string | null; attending: boolean; pax: number; message: string | null; at: Date };

export function RsvpTable({ rows, csvHref }: { rows: Rsvp[]; csvHref: string }) {
  const [filter, setFilter] = useState<"all" | "yes" | "no">("all");
  const [q, setQ] = useState("");
  const shown = useMemo(
    () =>
      rows.filter(
        (r) => (filter === "all" || (filter === "yes") === r.attending) && (!q.trim() || `${r.name} ${r.phone ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [rows, filter, q],
  );
  const tabs = [
    { id: "all", label: "Semua", n: rows.length },
    { id: "yes", label: "Hadir", n: rows.filter((r) => r.attending).length },
    { id: "no", label: "Tidak hadir", n: rows.filter((r) => !r.attending).length },
  ] as const;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex gap-1 rounded-xl bg-cream p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={filter === t.id}
              onClick={() => setFilter(t.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${filter === t.id ? "bg-white shadow-sm" : "text-muted hover:text-ink"}`}
            >
              {t.label} <span className="text-muted">{t.n}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 text-muted focus-within:border-gold-400">
            <Search className="size-4" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama" aria-label="Cari tetamu" className="w-32 bg-transparent py-2 text-sm text-ink outline-none sm:w-44" />
          </label>
          {rows.length > 0 && (
            <a href={csvHref} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold hover:border-gold-300">
              <Download className="size-4" /> CSV
            </a>
          )}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl bg-cream py-10 text-center text-sm text-muted">{rows.length ? "Tiada tetamu sepadan." : "Belum ada RSVP."}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="bg-cream text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Nama</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Orang</th>
                <th className="px-4 py-2.5 font-medium">Telefon</th>
                <th className="px-4 py-2.5 font-medium">Masa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.name}</p>
                    {r.message && <p className="mt-0.5 max-w-xs text-xs text-muted">{r.message}</p>}
                  </td>
                  <td className="px-4 py-3">{r.attending ? <Pill tone="green">Hadir</Pill> : <Pill tone="stone">Tidak hadir</Pill>}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{r.attending ? r.pax : "–"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{r.phone ?? "–"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">{fmtDateTime(r.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

type Wish = { id: string; name: string; message: string; status: "pending" | "shown" | "hidden" | "reported"; at: Date };

export function WishesManager({ cardId, rows }: { cardId: string; rows: Wish[] }) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const act = (id: string, status: "shown" | "hidden") => {
    setBusy(id);
    setError(null);
    start(async () => {
      const r = await setWishStatus(cardId, id, status);
      if (!r.ok) setError(r.error);
      setBusy(null);
    });
  };
  const order = { pending: 0, reported: 1, shown: 2, hidden: 3 };
  const sorted = [...rows].sort((a, b) => order[a.status] - order[b.status]);

  if (rows.length === 0) return <p className="rounded-xl bg-cream py-10 text-center text-sm text-muted">Belum ada ucapan daripada tetamu.</p>;
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {sorted.map((w) => (
        <div key={w.id} className={`rounded-2xl border p-4 ${w.status === "pending" ? "border-amber-200 bg-amber-50/40" : "border-line bg-white"} ${w.status === "hidden" ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{w.name}</p>
              <p className="text-xs text-muted">{fmtDateTime(w.at)}</p>
            </div>
            {w.status === "pending" && <Pill tone="amber">Menunggu semakan</Pill>}
            {w.status === "shown" && <Pill tone="green">Dipaparkan</Pill>}
            {w.status === "hidden" && <Pill tone="stone">Disembunyikan</Pill>}
            {w.status === "reported" && <Pill tone="red">Dilaporkan</Pill>}
          </div>
          <p className="mt-2 text-sm whitespace-pre-line text-ink-soft">{w.message}</p>
          <div className="mt-3 flex gap-2">
            {w.status !== "shown" && (
              <button type="button" disabled={pending && busy === w.id} onClick={() => act(w.id, "shown")} className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
                <Eye className="size-3.5" /> Papar
              </button>
            )}
            {w.status !== "hidden" && (
              <button type="button" disabled={pending && busy === w.id} onClick={() => act(w.id, "hidden")} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-gold-300 disabled:opacity-60">
                <EyeOff className="size-3.5" /> Sembunyi
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
