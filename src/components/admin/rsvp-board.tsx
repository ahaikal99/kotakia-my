"use client";

import { useState, useTransition } from "react";
import { Download, MessageCircle, Trash2 } from "lucide-react";
import { Pill, SearchBox, SummaryTile, selectCls } from "./card";
import { deleteRsvp } from "@/lib/admin-actions";
import type { AdminRsvp } from "@/lib/admin-data";
import { fmtDateTime, waLink } from "@/lib/format";
import { confirmDialog } from "@/components/ui/dialogs";

type Filter = "all" | "yes" | "no";
const PER_PAGE = 50;

export function RsvpBoard({ rsvps }: { rsvps: AdminRsvp[] }) {
  const [card, setCard] = useState("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PER_PAGE);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const cards = [...new Map(rsvps.map((r) => [r.cardId, r.cardTitle])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const scope = rsvps.filter((r) => card === "all" || r.cardId === card);
  const yes = scope.filter((r) => r.attending);
  const pax = yes.reduce((a, r) => a + r.pax, 0);

  const q = query.trim().toLowerCase();
  const rows = scope.filter((r) => (filter === "all" || (filter === "yes" ? r.attending : !r.attending)) && (!q || [r.name, r.phone, r.message].some((v) => v?.toLowerCase().includes(q))));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Kad jemputan" value={card} onChange={(e) => setCard(e.target.value)} className={`${selectCls} min-w-64 py-2.5 font-medium`}>
          <option value="all">Semua kad jemputan</option>
          {cards.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
        <a
          href={`/admin/rsvp/tetamu.csv${card === "all" ? "" : `?kad=${card}`}`}
          className="ml-auto inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-gold-300"
        >
          <Download className="size-4" />
          Eksport Senarai Tetamu
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Respons" value={String(scope.length)} note="borang RSVP dihantar" />
        <SummaryTile label="Jumlah Tetamu Hadir" value={String(pax)} note={`daripada ${yes.length} respons hadir`} />
        <SummaryTile label="Tidak Dapat Hadir" value={String(scope.length - yes.length)} note="respons" />
        <SummaryTile label="Kadar Kehadiran" value={scope.length ? `${Math.round((yes.length / scope.length) * 100)}%` : "-"} note="respons hadir / jumlah respons" />
      </div>

      <section className="rounded-2xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex max-w-full overflow-x-auto rounded-xl border border-line p-1 text-sm">
            {(
              [
                ["all", "Semua"],
                ["yes", "Hadir"],
                ["no", "Tidak hadir"],
              ] as [Filter, string][]
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${filter === k ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Cari nama, no. telefon atau mesej tetamu" />
        </div>
        {error && <p className="mx-4 mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-6 py-3 font-medium">Tetamu</th>
                {card === "all" && <th className="px-3 py-3 font-medium">Kad Jemputan</th>}
                <th className="px-3 py-3 font-medium">Kehadiran</th>
                <th className="px-3 py-3 text-right font-medium">Bil. Orang</th>
                <th className="px-3 py-3 font-medium">Mesej</th>
                <th className="px-3 py-3 font-medium">Dihantar</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, shown).map((r) => {
                const wa = waLink(r.phone);
                return (
                  <tr key={r.id} className="hover:bg-cream/50">
                    <td className="px-6 py-3">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-muted">{r.phone || "-"}</p>
                    </td>
                    {card === "all" && <td className="max-w-56 truncate px-3 py-3 text-muted">{r.cardTitle}</td>}
                    <td className="px-3 py-3">{r.attending ? <Pill tone="green">Hadir</Pill> : <Pill tone="stone">Tidak hadir</Pill>}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{r.attending ? r.pax : "-"}</td>
                    <td className="max-w-64 truncate px-3 py-3 text-muted" title={r.message ?? undefined}>
                      {r.message || "-"}
                    </td>
                    <td className="px-3 py-3 text-muted">{fmtDateTime(r.createdAt)}</td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex gap-1">
                        {wa && (
                          <a href={wa} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${r.name}`} className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink">
                            <MessageCircle className="size-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={pending}
                          aria-label={`Padam respons ${r.name}`}
                          onClick={async () => {
                            if (!(await confirmDialog({ title: `Padam respons ${r.name}?`, message: "Respons RSVP ini akan dibuang. Tindakan ini tidak boleh dibatalkan.", confirmLabel: "Padam", danger: true })))
                              return;
                            start(async () => {
                              setError(null);
                              const res = await deleteRsvp(r.id);
                              if (!res.ok) setError(res.error);
                            });
                          }}
                          className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="py-16 text-center">
              <p className="font-medium">{rsvps.length ? "Tiada respons ditemui" : "Belum ada RSVP"}</p>
              <p className="mt-1 text-sm text-muted">{rsvps.length ? "Cuba tukar tapisan atau kata carian." : "Respons tetamu dari semua kad muncul di sini."}</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 text-sm text-muted">
          <p>
            Memaparkan <span className="font-medium text-ink">{Math.min(shown, rows.length)}</span> daripada <span className="font-medium text-ink">{rows.length}</span> respons
          </p>
          {rows.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + PER_PAGE)} className="rounded-xl border border-line px-4 py-2 font-semibold text-ink hover:border-gold-300">
              Papar lagi
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
