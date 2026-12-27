"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, ChevronRight, Mail, MailOpen, MessageCircle, Phone, ShoppingBag, X } from "lucide-react";
import { Button, Pill, SearchBox, selectCls, type PillTone } from "./card";
import { StatusBadge } from "./status-badge";
import { orderTotal, rm, type Order } from "@/lib/admin-mock";
import { tarikh, type Customer, type InviteCard } from "@/lib/admin-mock-guests";

const statusMeta: Record<Customer["status"], { label: string; tone: PillTone }> = {
  active: { label: "Aktif", tone: "green" },
  inactive: { label: "Tidak aktif", tone: "stone" },
  blocked: { label: "Disekat", tone: "red" },
};

export function CustomersTable({
  customers,
  cards,
  orders,
}: {
  customers: Customer[];
  cards: InviteCard[];
  orders: Order[];
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [state, setState] = useState("all");
  const [selected, setSelected] = useState<Customer | null>(null);

  const states = [...new Set(customers.map((c) => c.state).filter((s) => s !== "—"))].sort();
  const q = query.trim().toLowerCase();
  const filtered = customers.filter(
    (c) =>
      (status === "all" || c.status === status) &&
      (state === "all" || c.state === state) &&
      (!q || [c.name, c.email, c.phone, c.id].some((v) => v.toLowerCase().includes(q))),
  );

  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <SearchBox value={query} onChange={setQuery} placeholder="Cari nama, emel, telefon atau ID" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
          <option value="all">Semua status</option>
          {Object.entries(statusMeta).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <select value={state} onChange={(e) => setState(e.target.value)} className={selectCls}>
          <option value="all">Semua negeri</option>
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-6 py-3 font-medium">Pelanggan</th>
              <th className="px-3 py-3 font-medium">Telefon</th>
              <th className="px-3 py-3 font-medium">Negeri</th>
              <th className="px-3 py-3 text-right font-medium">Kad</th>
              <th className="px-3 py-3 text-right font-medium">Perbelanjaan</th>
              <th className="px-3 py-3 font-medium">Daftar</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((c) => (
              <tr key={c.id} onClick={() => setSelected(c)} className="cursor-pointer hover:bg-cream/50">
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.name} />
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-muted">{c.phone}</td>
                <td className="px-3 py-3 text-muted">{c.state}</td>
                <td className="px-3 py-3 text-right tabular-nums">{c.cards}</td>
                <td className="px-3 py-3 text-right font-semibold tabular-nums">{rm(c.spent)}</td>
                <td className="px-3 py-3 text-muted">{tarikh(c.joined)}</td>
                <td className="px-3 py-3">
                  <Pill tone={statusMeta[c.status].tone}>{statusMeta[c.status].label}</Pill>
                </td>
                <td className="px-6 py-3 text-right text-muted">
                  <ChevronRight className="inline size-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <Empty />}
      </div>

      <p className="border-t border-line px-6 py-4 text-sm text-muted">
        Memaparkan <span className="font-medium text-ink">{filtered.length}</span> daripada{" "}
        <span className="font-medium text-ink">{customers.length}</span> pelanggan
      </p>

      {selected && (
        <CustomerDrawer
          customer={selected}
          cards={cards.filter((k) => k.owner === selected.name)}
          orders={orders.filter((o) => o.customer === selected.name)}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

function Avatar({ name, size = "size-9 text-base" }: { name: string; size?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-gold-100 font-serif font-semibold text-gold-800 ${size}`}>
      {name.charAt(0)}
    </span>
  );
}

function Empty() {
  return (
    <div className="py-16 text-center">
      <p className="font-medium">Tiada pelanggan ditemui</p>
      <p className="mt-1 text-sm text-muted">Cuba tukar tapisan atau kata carian.</p>
    </div>
  );
}

function CustomerDrawer({
  customer: c,
  cards,
  orders,
  onClose,
}: {
  customer: Customer;
  cards: InviteCard[];
  orders: Order[];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="pattern-diamond relative bg-ink px-6 pb-6 pt-5 text-white">
          <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10">
            <X className="size-5" />
          </button>
          <Avatar name={c.name} size="size-14 text-2xl" />
          <h2 className="mt-3 font-serif text-3xl font-semibold">{c.name}</h2>
          <p className="text-sm text-white/60">
            {c.id} · Daftar {tarikh(c.joined)} · Aktif {c.lastActive.toLowerCase()}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            {[
              [String(c.orders), "Pesanan"],
              [String(c.cards), "Kad"],
              [rm(c.spent), "Belanja"],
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
              <span className="text-ink">{c.email}</span>
            </p>
            <p className="flex items-center gap-2.5 text-muted">
              <Phone className="size-4" />
              <span className="text-ink">{c.phone}</span>
            </p>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <MailOpen className="size-4 text-gold-600" /> Kad Jemputan
            </h3>
            {cards.length === 0 ? (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">Belum ada kad.</p>
            ) : (
              <ul className="space-y-2">
                {cards.map((k) => (
                  <li key={k.slug} className="flex items-center gap-3 rounded-xl border border-line p-3">
                    <span className={`h-12 w-9 shrink-0 rounded-md bg-gradient-to-b ${k.tone} ring-1 ring-black/5`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{k.title}</p>
                      <p className="text-xs text-muted">
                        {k.eventType} · {tarikh(k.eventDate)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag className="size-4 text-gold-600" /> Pesanan
            </h3>
            {orders.length === 0 ? (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">Belum ada pesanan.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/pesanan/${o.id}`} className="flex items-center justify-between gap-3 p-3 hover:bg-cream/60">
                      <div>
                        <p className="text-sm font-medium">{o.id}</p>
                        <p className="text-xs text-muted">Pakej {o.pkg}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">{rm(orderTotal(o))}</span>
                        <StatusBadge status={o.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex gap-3 border-t border-line px-6 py-4">
          <Button variant="outline" className="flex-1 text-red-600 hover:border-red-200">
            <Ban className="size-4" />
            {c.status === "blocked" ? "Buka Sekatan" : "Sekat Akaun"}
          </Button>
          <Button className="flex-1">
            <MessageCircle className="size-4 text-gold-400" />
            WhatsApp
          </Button>
        </div>
      </aside>
    </div>
  );
}
