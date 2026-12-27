"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { selectCls } from "./card";
import { orderStatusMeta, StatusBadge, type OrderStatus } from "./status-badge";
import type { AdminOrderRow } from "@/lib/admin-data";
import { fmtDateTime } from "@/lib/format";
import { methodLabel, providerLabel, rm2 } from "@/lib/payment-labels";

const tabs: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "Semua" },
  ...(["paid", "pending", "failed", "refunded", "cancelled"] as const).map((k) => ({ key: k, label: orderStatusMeta[k].label })),
];
const PER_PAGE = 25;
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit" });

export function OrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [pkg, setPkg] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const packages = useMemo(() => [...new Set(orders.map((o) => o.packageName).filter((p): p is string => !!p))].sort(), [orders]);
  const q = query.trim().toLowerCase();
  const inScope = orders.filter((o) => {
    if (pkg !== "all" && o.packageName !== pkg) return false;
    const d = dayKey.format(new Date(o.createdAt));
    if (from && d < from) return false;
    if (to && d > to) return false;
    return !q || [o.orderNo, o.customerName, o.customerEmail, o.templateName, o.cardTitle, o.paymentRef, o.cardSlug].some((v) => v?.toLowerCase().includes(q));
  });
  const filtered = inScope.filter((o) => tab === "all" || o.status === tab);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const count = (key: (typeof tabs)[number]["key"]) => (key === "all" ? inScope.length : inScope.filter((o) => o.status === key).length);
  const resetPage = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex gap-1 overflow-x-auto border-b border-line px-4 pt-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => resetPage(setTab)(t.key)}
              className={`relative flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm transition ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-ink text-white" : "bg-cream text-muted"}`}>{count(t.key)}</span>
              {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-gold-500" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm text-muted focus-within:border-gold-400">
          <Search className="size-4" />
          <input
            value={query}
            onChange={(e) => resetPage(setQuery)(e.target.value)}
            placeholder="Cari no. pesanan, pelanggan, kad atau rujukan bayaran"
            className="w-full bg-transparent text-ink outline-none placeholder:text-muted/70"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Kosongkan carian">
              <X className="size-4" />
            </button>
          )}
        </div>
        <select aria-label="Pakej" value={pkg} onChange={(e) => resetPage(setPkg)(e.target.value)} className={selectCls}>
          <option value="all">Semua pakej</option>
          {packages.map((p) => (
            <option key={p} value={p}>
              Pakej {p}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1.5 text-sm text-muted">
          <input type="date" aria-label="Dari tarikh" value={from} max={to || undefined} onChange={(e) => resetPage(setFrom)(e.target.value)} className={selectCls} />
          <span>hingga</span>
          <input type="date" aria-label="Hingga tarikh" value={to} min={from || undefined} onChange={(e) => resetPage(setTo)(e.target.value)} className={selectCls} />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-6 py-3 font-medium">No. Pesanan</th>
              <th className="px-3 py-3 font-medium">Pelanggan</th>
              <th className="px-3 py-3 font-medium">Kad & Pakej</th>
              <th className="px-3 py-3 font-medium">Bayaran</th>
              <th className="px-3 py-3 text-right font-medium">Jumlah</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((o) => (
              <tr key={o.id} className="group hover:bg-cream/50">
                <td className="px-6 py-3.5">
                  <Link href={`/admin/pesanan/${o.id}`} className="font-mono text-[13px] font-medium hover:text-gold-700">
                    {o.orderNo ?? o.id.slice(0, 8)}
                  </Link>
                  <p className="text-xs text-muted">{fmtDateTime(o.createdAt)}</p>
                </td>
                <td className="max-w-56 px-3 py-3.5">
                  <p className="truncate font-medium">{o.customerName}</p>
                  <p className="truncate text-xs text-muted">{o.customerEmail}</p>
                </td>
                <td className="max-w-64 px-3 py-3.5">
                  <p className="truncate">{o.cardTitle ?? "-"}</p>
                  <p className="truncate text-xs text-muted">
                    {o.templateName ?? "Template dipadam"} · Pakej {o.packageName ?? "-"}
                  </p>
                </td>
                <td className="px-3 py-3.5">
                  <p>{methodLabel(o.paymentMethod)}</p>
                  <p className="text-xs text-muted">{o.paymentProvider ? providerLabel(o.paymentProvider) : "Belum dibayar"}</p>
                </td>
                <td className="px-3 py-3.5 text-right font-semibold tabular-nums">{rm2(o.amountCents)}</td>
                <td className="px-3 py-3.5">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-6 py-3.5 text-right">
                  <Link href={`/admin/pesanan/${o.id}`} aria-label={`Lihat ${o.orderNo}`} className="inline-flex rounded-lg p-1.5 text-muted transition hover:bg-white hover:text-ink">
                    <ChevronRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {rows.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-medium">{orders.length ? "Tiada pesanan ditemui" : "Belum ada pesanan"}</p>
            <p className="mt-1 text-sm text-muted">{orders.length ? "Cuba tukar tapisan atau kata carian." : "Pesanan muncul di sini bila pelanggan menempah kad."}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 text-sm text-muted">
        <p>
          Memaparkan <span className="font-medium text-ink">{rows.length}</span> daripada <span className="font-medium text-ink">{filtered.length}</span> pesanan
        </p>
        {pages > 1 && (
          <div className="flex items-center gap-1">
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="rounded-lg border border-line p-1.5 disabled:opacity-40" aria-label="Sebelum">
              <ChevronLeft className="size-4" />
            </button>
            <span className="px-3 tabular-nums">
              {current} / {pages}
            </span>
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="rounded-lg border border-line p-1.5 disabled:opacity-40" aria-label="Seterusnya">
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
