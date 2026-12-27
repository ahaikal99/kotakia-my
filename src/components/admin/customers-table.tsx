"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Ban, ChevronRight, ExternalLink, Mail, MailOpen, MessageCircle, Phone, ShoppingBag, Unlock, X } from "lucide-react";
import { Button, Pill, SearchBox, selectCls } from "./card";
import { ErrorNote } from "./modal";
import { StatusBadge } from "./status-badge";
import { setCustomerActive } from "@/lib/admin-actions";
import type { AdminCustomer } from "@/lib/admin-data";
import { fmtDate, fmtDateTime, fmtEvent, waLink } from "@/lib/format";
import { rm2 } from "@/lib/payment-labels";
import { confirmDialog } from "@/components/ui/dialogs";

export function CustomersTable({ customers, initialQuery = "" }: { customers: AdminCustomer[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [paying, setPaying] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = customers.filter(
    (c) =>
      (status === "all" || (status === "active" ? c.isActive : !c.isActive)) &&
      (paying === "all" || (paying === "yes" ? c.spentCents > 0 : c.spentCents === 0)) &&
      (!q || [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q))),
  );
  const selected = customers.find((c) => c.id === selectedId) ?? null;

  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <SearchBox value={query} onChange={setQuery} placeholder="Cari nama, emel atau telefon" />
        <select aria-label="Status akaun" value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
          <option value="all">Semua status</option>
          <option value="active">Aktif</option>
          <option value="blocked">Disekat</option>
        </select>
        <select aria-label="Pembelian" value={paying} onChange={(e) => setPaying(e.target.value)} className={selectCls}>
          <option value="all">Semua pelanggan</option>
          <option value="yes">Pernah membeli</option>
          <option value="no">Belum membeli</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-6 py-3 font-medium">Pelanggan</th>
              <th className="px-3 py-3 font-medium">Telefon</th>
              <th className="px-3 py-3 text-right font-medium">Pesanan</th>
              <th className="px-3 py-3 text-right font-medium">Kad</th>
              <th className="px-3 py-3 text-right font-medium">Perbelanjaan</th>
              <th className="px-3 py-3 font-medium">Daftar</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((c) => (
              <tr key={c.id} onClick={() => setSelectedId(c.id)} className="cursor-pointer hover:bg-cream/50">
                <td className="max-w-72 px-6 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.name} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-muted">{c.phone || "-"}</td>
                <td className="px-3 py-3 text-right tabular-nums">{c.orderCount}</td>
                <td className="px-3 py-3 text-right tabular-nums">{c.cardCount}</td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums">{rm2(c.spentCents)}</td>
                <td className="px-3 py-3 text-muted">{fmtDate(c.createdAt)}</td>
                <td className="px-3 py-3">{c.isActive ? <Pill tone="green">Aktif</Pill> : <Pill tone="red">Disekat</Pill>}</td>
                <td className="px-6 py-3 text-right text-muted">
                  <ChevronRight className="inline size-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <p className="font-medium">{customers.length ? "Tiada pelanggan ditemui" : "Belum ada pelanggan"}</p>
            <p className="mt-1 text-sm text-muted">{customers.length ? "Cuba tukar tapisan atau kata carian." : "Pelanggan muncul di sini selepas mendaftar akaun."}</p>
          </div>
        )}
      </div>

      <p className="border-t border-line px-6 py-4 text-sm text-muted">
        Memaparkan <span className="font-medium text-ink">{filtered.length}</span> daripada <span className="font-medium text-ink">{customers.length}</span> pelanggan
      </p>

      {selected && <CustomerDrawer key={selected.id} customer={selected} onClose={() => setSelectedId(null)} />}
    </section>
  );
}

function Avatar({ name, size = "size-9 text-base" }: { name: string; size?: string }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-full bg-gold-100 font-serif font-semibold text-gold-800 ${size}`}>{name.charAt(0)}</span>;
}

function CustomerDrawer({ customer: c, onClose }: { customer: AdminCustomer; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const wa = waLink(c.phone, `Salam ${c.name}, ini daripada Kotakia.`);
  const toggle = async () => {
    if (
      c.isActive &&
      !(await confirmDialog({
        title: `Sekat akaun ${c.name}?`,
        message: "Pelanggan akan dilog keluar dan tidak boleh log masuk. Kad sedia ada kekal.",
        confirmLabel: "Sekat akaun",
        danger: true,
      }))
    )
      return;
    start(async () => {
      setError(null);
      const r = await setCustomerActive(c.id, !c.isActive);
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={c.name} className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="pattern-diamond relative bg-ink px-6 pb-6 pt-5 text-white">
          <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10">
            <X className="size-5" />
          </button>
          <Avatar name={c.name} size="size-14 text-2xl" />
          <h2 className="mt-3 font-serif text-3xl font-semibold">{c.name}</h2>
          <p className="text-sm text-white/60">
            Daftar {fmtDate(c.createdAt)} · {c.lastLoginAt ? `Log masuk terakhir ${fmtDateTime(c.lastLoginAt)}` : "Belum log masuk"}
          </p>
          {!c.isActive && <p className="mt-2 inline-block rounded-full bg-red-500/20 px-2.5 py-1 text-xs font-semibold text-red-200">Akaun disekat</p>}
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[
              [String(c.orderCount), "Pesanan"],
              [String(c.cardCount), "Kad"],
              [rm2(c.spentCents), "Belanja"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-white/5 py-2.5">
                <p className="font-serif text-xl font-semibold text-gold-300">{n}</p>
                <p className="text-[11px] text-white/50">{l}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-6 p-6">
          <div className="space-y-2.5 text-sm">
            <p className="flex items-center gap-2.5 text-muted">
              <Mail className="size-4" />
              <a href={`mailto:${c.email}`} className="text-ink hover:text-gold-700">
                {c.email}
              </a>
            </p>
            <p className="flex items-center gap-2.5 text-muted">
              <Phone className="size-4" />
              <span className="text-ink">{c.phone || "-"}</span>
            </p>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <MailOpen className="size-4 text-gold-600" /> Kad Jemputan
            </h3>
            {c.cards.length === 0 ? (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">Belum ada kad.</p>
            ) : (
              <ul className="space-y-2">
                {c.cards.map((k) => (
                  <li key={k.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{k.title}</p>
                      <p className="text-xs text-muted">
                        {fmtEvent(k.startsAt) ?? "Tarikh belum ditetapkan"} · {k.isPublished ? "Diterbitkan" : "Tidak diterbitkan"}
                      </p>
                    </div>
                    {k.isPublished && (
                      <a href={`/k/${k.slug}`} target="_blank" rel="noreferrer" aria-label={`Buka ${k.title}`} className="rounded-lg p-1.5 text-muted hover:bg-cream hover:text-ink">
                        <ExternalLink className="size-4" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="size-4 text-gold-600" /> Pesanan
            </h3>
            {c.orders.length === 0 ? (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">Belum ada pesanan.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {c.orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/pesanan/${o.id}`} className="flex items-center justify-between gap-3 p-3 hover:bg-cream/60">
                      <div>
                        <p className="font-mono text-sm font-medium">{o.orderNo}</p>
                        <p className="text-xs text-muted">
                          Pakej {o.packageName ?? "-"} · {fmtDate(o.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">{rm2(o.amountCents)}</span>
                        <StatusBadge status={o.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>

        <div className="flex gap-3 border-t border-line px-6 py-4">
          <Button variant="outline" disabled={pending} onClick={toggle} className={`flex-1 ${c.isActive ? "text-red-600 hover:border-red-200" : ""}`}>
            {c.isActive ? <Ban className="size-4" /> : <Unlock className="size-4" />}
            {pending ? "Memproses..." : c.isActive ? "Sekat Akaun" : "Buka Sekatan"}
          </Button>
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
              <MessageCircle className="size-4 text-gold-400" />
              WhatsApp
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}
