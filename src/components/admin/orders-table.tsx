"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ChevronRight as Arrow, Search, X } from "lucide-react";
import { orderStatusMeta, StatusBadge } from "./status-badge";
import { orderTotal, rm, type Order, type OrderStatus } from "@/lib/admin-mock";

const tabs: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "paid", label: orderStatusMeta.paid.label },
  { key: "pending", label: orderStatusMeta.pending.label },
  { key: "failed", label: orderStatusMeta.failed.label },
  { key: "refunded", label: orderStatusMeta.refunded.label },
];

export function OrdersTable({ orders }: { orders: Order[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [pkg, setPkg] = useState("all");

  const packages = useMemo(() => [...new Set(orders.map((o) => o.pkg))], [orders]);

  const filtered = orders.filter((o) => {
    if (tab !== "all" && o.status !== tab) return false;
    if (pkg !== "all" && o.pkg !== pkg) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [o.id, o.customer, o.email, o.template, o.ref].some((v) => v.toLowerCase().includes(q));
  });

  const count = (key: (typeof tabs)[number]["key"]) =>
    key === "all" ? orders.length : orders.filter((o) => o.status === key).length;

  return (
    <section className="rounded-2xl border border-line bg-white">
      {/* Tab status */}
      <div className="flex gap-1 overflow-x-auto border-b border-line px-4 pt-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`relative flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm transition ${
                active ? "font-semibold text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                  active ? "bg-ink text-white" : "bg-cream text-muted"
                }`}
              >
                {count(t.key)}
              </span>
              {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-gold-500" />}
            </button>
          );
        })}
      </div>

      {/* Tapisan */}
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm text-muted focus-within:border-gold-400">
          <Search className="size-4" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari no. pesanan, nama, emel atau rujukan bayaran"
            className="w-full bg-transparent text-ink outline-none placeholder:text-muted/70"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Kosongkan carian">
              <X className="size-4" />
            </button>
          )}
        </div>
        <select
          value={pkg}
          onChange={(e) => setPkg(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-gold-400"
        >
          <option value="all">Semua pakej</option>
          {packages.map((p) => (
            <option key={p} value={p}>
              Pakej {p}
            </option>
          ))}
        </select>
        <span className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-muted">
          <CalendarDays className="size-4" />1 – 31 Dis 2026
        </span>
      </div>

      {/* Jadual */}
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-6 py-3 font-medium">No. Pesanan</th>
              <th className="px-3 py-3 font-medium">Pelanggan</th>
              <th className="px-3 py-3 font-medium">Template & Pakej</th>
              <th className="px-3 py-3 font-medium">Bayaran</th>
              <th className="px-3 py-3 text-right font-medium">Jumlah</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((o) => (
              <tr key={o.id} className="group hover:bg-cream/50">
                <td className="px-6 py-3.5">
                  <Link href={`/admin/pesanan/${o.id}`} className="font-medium hover:text-gold-700">
                    {o.id}
                  </Link>
                  <p className="text-xs text-muted">{o.createdAt}</p>
                </td>
                <td className="px-3 py-3.5">
                  <p className="font-medium">{o.customer}</p>
                  <p className="text-xs text-muted">{o.email}</p>
                </td>
                <td className="px-3 py-3.5">
                  <p>{o.template}</p>
                  <p className="text-xs text-muted">
                    Pakej {o.pkg}
                    {o.addons.length > 0 && ` · +${o.addons.length} tambahan`}
                  </p>
                </td>
                <td className="px-3 py-3.5">
                  <p className="whitespace-nowrap">{o.method}</p>
                  <p className="text-xs text-muted">{o.provider}</p>
                </td>
                <td className="px-3 py-3.5 text-right font-semibold tabular-nums">{rm(orderTotal(o))}</td>
                <td className="px-3 py-3.5">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-6 py-3.5 text-right">
                  <Link
                    href={`/admin/pesanan/${o.id}`}
                    aria-label={`Lihat ${o.id}`}
                    className="inline-flex rounded-lg p-1.5 text-muted transition hover:bg-white hover:text-ink"
                  >
                    <Arrow className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-medium">Tiada pesanan ditemui</p>
            <p className="mt-1 text-sm text-muted">Cuba tukar tapisan atau kata carian.</p>
          </div>
        )}
      </div>

      {/* Penomboran (paparan sahaja) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 text-sm text-muted">
        <p>
          Memaparkan <span className="font-medium text-ink">{filtered.length}</span> daripada{" "}
          <span className="font-medium text-ink">{orders.length}</span> pesanan
        </p>
        <div className="flex items-center gap-1">
          <button type="button" className="rounded-lg border border-line p-1.5" aria-label="Sebelum">
            <ChevronLeft className="size-4" />
          </button>
          <span className="rounded-lg bg-ink px-3 py-1 text-white">1</span>
          <button type="button" className="rounded-lg border border-line p-1.5" aria-label="Seterusnya">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
