"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Flag, Trash2 } from "lucide-react";
import { Pill, SearchBox, selectCls, type PillTone } from "./card";
import { deleteWish, setWishStatusAdmin } from "@/lib/admin-actions";
import type { AdminWish } from "@/lib/admin-data";
import { fmtDateTime } from "@/lib/format";
import { confirmDialog } from "@/components/ui/dialogs";

type WishStatus = AdminWish["status"];
const statusMeta: Record<WishStatus, { label: string; tone: PillTone }> = {
  pending: { label: "Menunggu kelulusan", tone: "amber" },
  shown: { label: "Dipaparkan", tone: "green" },
  hidden: { label: "Disembunyikan", tone: "stone" },
  reported: { label: "Dilaporkan", tone: "red" },
};
const tabs: ("all" | WishStatus)[] = ["all", "pending", "reported", "shown", "hidden"];
const PER_PAGE = 30;

export function WishesBoard({ wishes }: { wishes: AdminWish[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [card, setCard] = useState("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PER_PAGE);

  const cards = [...new Map(wishes.map((w) => [w.cardId, w.cardTitle])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const q = query.trim().toLowerCase();
  const list = wishes.filter((w) => (tab === "all" || w.status === tab) && (card === "all" || w.cardId === card) && (!q || [w.name, w.message].some((v) => v.toLowerCase().includes(q))));
  const reported = wishes.filter((w) => w.status === "reported").length;

  return (
    <div className="space-y-4">
      {reported > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          <Flag className="size-5 shrink-0" />
          <p>
            <span className="font-semibold">{reported} ucapan dilaporkan.</span> Sila semak dan ambil tindakan.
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
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${tab === t ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"}`}
              >
                {t === "all" ? "Semua" : statusMeta[t].label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Cari nama atau isi ucapan" />
        <select aria-label="Kad" value={card} onChange={(e) => setCard(e.target.value)} className={selectCls}>
          <option value="all">Semua kad</option>
          {cards.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-medium">{wishes.length ? "Tiada ucapan ditemui" : "Belum ada ucapan"}</p>
          <p className="mt-1 text-sm text-muted">{wishes.length ? "Cuba tukar tapisan atau kata carian." : "Ucapan tetamu dari semua kad muncul di sini."}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.slice(0, shown).map((w) => (
            <WishItem key={w.id} w={w} />
          ))}
        </ul>
      )}
      {list.length > shown && (
        <div className="text-center">
          <button type="button" onClick={() => setShown((n) => n + PER_PAGE)} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:border-gold-300">
            Papar lagi ({list.length - shown})
          </button>
        </div>
      )}
    </div>
  );
}

function WishItem({ w }: { w: AdminWish }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Ralat");
    });
  return (
    <li className={`rounded-2xl border bg-white p-5 ${w.status === "reported" ? "border-red-200" : "border-line"} ${w.status === "hidden" ? "opacity-70" : ""} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-100 font-serif text-lg font-semibold text-gold-800">{w.name.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-semibold">{w.name}</p>
            <Pill tone={statusMeta[w.status].tone}>{statusMeta[w.status].label}</Pill>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            untuk <span className="font-medium text-ink">{w.cardTitle}</span> ({w.ownerName}) · {fmtDateTime(w.createdAt)}
          </p>
          <p className="mt-3 font-serif text-lg leading-relaxed break-words whitespace-pre-line text-ink/90">&ldquo;{w.message}&rdquo;</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3 text-xs">
        {error && <span className="mr-auto text-red-600">{error}</span>}
        {w.status === "shown" ? (
          <Action disabled={pending} onClick={() => run(() => setWishStatusAdmin(w.id, "hidden"))}>
            <EyeOff className="size-3.5" /> Sembunyikan
          </Action>
        ) : (
          <Action disabled={pending} onClick={() => run(() => setWishStatusAdmin(w.id, "shown"))}>
            <Eye className="size-3.5" /> {w.status === "reported" ? "Abaikan laporan & papar" : w.status === "pending" ? "Luluskan & papar" : "Paparkan semula"}
          </Action>
        )}
        {w.status === "reported" && (
          <Action disabled={pending} onClick={() => run(() => setWishStatusAdmin(w.id, "hidden"))}>
            <EyeOff className="size-3.5" /> Sembunyikan
          </Action>
        )}
        <Action
          danger
          disabled={pending}
          onClick={async () => {
            if (await confirmDialog({ title: `Padam ucapan daripada ${w.name}?`, message: "Tindakan ini tidak boleh dibatalkan.", confirmLabel: "Padam", danger: true }))
              run(() => deleteWish(w.id));
          }}
        >
          <Trash2 className="size-3.5" /> Padam
        </Action>
      </div>
    </li>
  );
}

function Action({ children, onClick, danger, disabled }: { children: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition disabled:opacity-50 ${
        danger ? "border-line text-red-600 hover:border-red-200 hover:bg-red-50" : "border-line hover:border-gold-300"
      }`}
    >
      {children}
    </button>
  );
}
