"use client";

import { useState } from "react";
import { Eye, EyeOff, Flag, Heart, Trash2 } from "lucide-react";
import { Pill, SearchBox, selectCls, type PillTone } from "./card";
import type { Wish, WishStatus } from "@/lib/admin-mock-guests";

const statusMeta: Record<WishStatus, { label: string; tone: PillTone }> = {
  shown: { label: "Dipaparkan", tone: "green" },
  hidden: { label: "Disembunyikan", tone: "stone" },
  reported: { label: "Dilaporkan", tone: "red" },
};

const tabs: ("all" | WishStatus)[] = ["all", "reported", "shown", "hidden"];

export function WishesBoard({ wishes: initial, cards }: { wishes: Wish[]; cards: { slug: string; title: string }[] }) {
  // Perubahan hanya di skrin; belum disimpan ke database
  const [wishes, setWishes] = useState(initial);
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [card, setCard] = useState("all");
  const [query, setQuery] = useState("");

  const title = (slug: string) => cards.find((c) => c.slug === slug)?.title ?? slug;
  const setStatus = (id: number, status: WishStatus) =>
    setWishes((ws) => ws.map((w) => (w.id === id ? { ...w, status } : w)));
  const remove = (id: number) => setWishes((ws) => ws.filter((w) => w.id !== id));

  const q = query.trim().toLowerCase();
  const list = wishes.filter(
    (w) =>
      (tab === "all" || w.status === tab) &&
      (card === "all" || w.card === card) &&
      (!q || [w.name, w.message].some((v) => v.toLowerCase().includes(q))),
  );
  const reported = wishes.filter((w) => w.status === "reported").length;

  return (
    <div className="space-y-4">
      {reported > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          <Flag className="size-5 shrink-0" />
          <p>
            <span className="font-semibold">{reported} ucapan dilaporkan</span> oleh pemilik kad atau tetamu. Sila
            semak dan ambil tindakan.
          </p>
          {tab !== "reported" && (
            <button type="button" onClick={() => setTab("reported")} className="ml-auto whitespace-nowrap font-semibold hover:underline">
              Semak sekarang
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1 text-sm">
          {tabs.map((t) => {
            const n = t === "all" ? wishes.length : wishes.filter((w) => w.status === t).length;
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
        <SearchBox value={query} onChange={setQuery} placeholder="Cari nama atau isi ucapan" />
        <select value={card} onChange={(e) => setCard(e.target.value)} className={selectCls}>
          <option value="all">Semua kad</option>
          {cards.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-medium">Tiada ucapan ditemui</p>
          <p className="mt-1 text-sm text-muted">Cuba tukar tapisan atau kata carian.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((w) => (
            <li
              key={w.id}
              className={`rounded-2xl border bg-white p-5 ${w.status === "reported" ? "border-red-200" : "border-line"} ${
                w.status === "hidden" ? "opacity-70" : ""
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-100 font-serif text-lg font-semibold text-gold-800">
                  {w.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="font-semibold">{w.name}</p>
                    <Pill tone={statusMeta[w.status].tone}>{statusMeta[w.status].label}</Pill>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    untuk <span className="font-medium text-ink">{title(w.card)}</span> · {w.time}
                  </p>
                  <p className="mt-3 font-serif text-lg leading-relaxed text-ink/90">&ldquo;{w.message}&rdquo;</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs">
                <span className="mr-auto inline-flex items-center gap-1 text-muted">
                  <Heart className="size-3.5" /> {w.likes} suka
                </span>
                {w.status === "reported" && (
                  <Action onClick={() => setStatus(w.id, "shown")}>
                    <Eye className="size-3.5" /> Abaikan laporan
                  </Action>
                )}
                {w.status === "shown" && (
                  <Action onClick={() => setStatus(w.id, "hidden")}>
                    <EyeOff className="size-3.5" /> Sembunyikan
                  </Action>
                )}
                {w.status === "hidden" && (
                  <Action onClick={() => setStatus(w.id, "shown")}>
                    <Eye className="size-3.5" /> Paparkan semula
                  </Action>
                )}
                <Action danger onClick={() => remove(w.id)}>
                  <Trash2 className="size-3.5" /> Padam
                </Action>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Action({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition ${
        danger ? "border-line text-red-600 hover:border-red-200 hover:bg-red-50" : "border-line hover:border-gold-300"
      }`}
    >
      {children}
    </button>
  );
}
