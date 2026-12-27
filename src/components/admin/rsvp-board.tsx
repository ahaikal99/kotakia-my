"use client";

import { useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import { Button, Pill, SearchBox, SummaryTile, selectCls } from "./card";
import type { Rsvp } from "@/lib/admin-mock-guests";

type Filter = "all" | "yes" | "no";

export function RsvpBoard({ rsvps, cards }: { rsvps: Rsvp[]; cards: { slug: string; title: string }[] }) {
  const [card, setCard] = useState("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const title = (slug: string) => cards.find((c) => c.slug === slug)?.title ?? slug;
  const scope = rsvps.filter((r) => card === "all" || r.card === card);
  const yes = scope.filter((r) => r.attending);
  const pax = yes.reduce((a, r) => a + r.pax, 0);

  const q = query.trim().toLowerCase();
  const rows = scope.filter(
    (r) =>
      (filter === "all" || (filter === "yes" ? r.attending : !r.attending)) &&
      (!q || [r.name, r.phone].some((v) => v.toLowerCase().includes(q))),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <select value={card} onChange={(e) => setCard(e.target.value)} className={`${selectCls} min-w-64 py-2.5 font-medium`}>
          <option value="all">Semua kad jemputan</option>
          {cards.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </select>
        <Button variant="outline" className="ml-auto">
          <Download className="size-4" />
          Eksport Senarai Tetamu
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Respons" value={String(scope.length)} note="borang RSVP dihantar" />
        <SummaryTile label="Jumlah Tetamu Hadir" value={String(pax)} note={`daripada ${yes.length} respons hadir`} />
        <SummaryTile label="Tidak Dapat Hadir" value={String(scope.length - yes.length)} note="respons" />
        <SummaryTile
          label="Kadar Kehadiran"
          value={scope.length ? `${Math.round((yes.length / scope.length) * 100)}%` : "—"}
          note="respons hadir / jumlah respons"
        />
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
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                  filter === k ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Cari nama atau no. telefon tetamu" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-6 py-3 font-medium">Tetamu</th>
                {card === "all" && <th className="px-3 py-3 font-medium">Kad Jemputan</th>}
                <th className="px-3 py-3 font-medium">Kehadiran</th>
                <th className="px-3 py-3 text-right font-medium">Bil. Orang</th>
                <th className="px-3 py-3 font-medium">Sesi</th>
                <th className="px-3 py-3 font-medium">Dihantar</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-cream/50">
                  <td className="px-6 py-3">
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-muted">{r.phone}</p>
                  </td>
                  {card === "all" && <td className="px-3 py-3 text-muted">{title(r.card)}</td>}
                  <td className="px-3 py-3">
                    {r.attending ? <Pill tone="green">Hadir</Pill> : <Pill tone="stone">Tidak hadir</Pill>}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">{r.attending ? r.pax : "—"}</td>
                  <td className="px-3 py-3 text-muted">{r.session ?? "—"}</td>
                  <td className="px-3 py-3 text-muted">{r.submitted}</td>
                  <td className="px-6 py-3 text-right">
                    <button type="button" aria-label={`WhatsApp ${r.name}`} className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink">
                      <MessageCircle className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="py-16 text-center">
              <p className="font-medium">Tiada respons ditemui</p>
              <p className="mt-1 text-sm text-muted">Cuba tukar tapisan atau kata carian.</p>
            </div>
          )}
        </div>

        <p className="border-t border-line px-6 py-4 text-sm text-muted">
          Memaparkan <span className="font-medium text-ink">{rows.length}</span> daripada{" "}
          <span className="font-medium text-ink">{scope.length}</span> respons
        </p>
      </section>
    </div>
  );
}
