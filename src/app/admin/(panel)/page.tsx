import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Ellipsis, MapPin, Plus, Sparkles } from "lucide-react";
import { Card, CardHeader, LinkText } from "@/components/admin/card";
import { SalesChart } from "@/components/admin/sales-chart";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import {
  monthlySales,
  popularTemplates,
  recentOrders,
  stats,
  upcomingEvents,
} from "@/lib/admin-mock";

export const metadata: Metadata = { title: "Dashboard · Ecard Kotakia" };

export default function AdminDashboard() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Tajuk */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Khamis, 25 Disember 2026</p>
          <h1 className="font-serif text-4xl font-semibold">Selamat datang, Admin</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium hover:border-gold-300"
          >
            Muat Turun Laporan
          </button>
          <Link
            href="/admin/editor"
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft"
          >
            <Plus className="size-4 text-gold-400" />
            Design Baru
          </Link>
        </div>
      </div>

      {/* Statistik */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Carta jualan */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Jualan Bulanan"
            subtitle="Jumlah jualan 2026: RM 157,190"
            action={
              <div className="flex rounded-lg border border-line p-0.5 text-xs">
                {["7 hari", "30 hari", "12 bulan"].map((r) => (
                  <span
                    key={r}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 ${
                      r === "12 bulan" ? "bg-ink font-medium text-white" : "text-muted"
                    }`}
                  >
                    {r}
                  </span>
                ))}
              </div>
            }
          />
          <SalesChart data={monthlySales} />
        </Card>

        {/* CTA editor */}
        <div className="pattern-diamond relative flex flex-col justify-between overflow-hidden rounded-2xl bg-ink p-6 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-2.5 py-1 text-xs font-medium text-gold-300">
              <Sparkles className="size-3.5" />
              Studio Design
            </span>
            <h3 className="mt-4 font-serif text-3xl font-semibold leading-tight">
              Cipta template kad jemputan baru
            </h3>
            <p className="mt-2 text-sm text-white/60">
              Seret, lepas dan susun elemen dengan editor canvas. Tandakan medan yang pelanggan
              boleh isi.
            </p>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              ["48", "Template"],
              ["6", "Kategori"],
              ["3", "Draf"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-white/5 py-3">
                <p className="font-serif text-2xl font-semibold text-gold-300">{n}</p>
                <p className="text-[11px] text-white/50">{l}</p>
              </div>
            ))}
          </div>
          <Link
            href="/admin/editor"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-400 py-3 text-sm font-semibold text-ink hover:bg-gold-300"
          >
            Buka Editor
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Pesanan terkini */}
        <Card className="pb-2 xl:col-span-2" flush>
          <div className="px-6 pt-6">
            <CardHeader title="Pesanan Terkini" subtitle="5 pesanan terbaru" action={<LinkText>Lihat semua</LinkText>} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-line bg-cream/60 text-left text-xs font-medium uppercase tracking-wide text-muted">
                  <th className="px-6 py-3 font-medium">No. Pesanan</th>
                  <th className="px-3 py-3 font-medium">Pelanggan</th>
                  <th className="px-3 py-3 font-medium">Template</th>
                  <th className="px-3 py-3 text-right font-medium">Jumlah</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-cream/50">
                    <td className="px-6 py-3.5">
                      <p className="font-medium">{o.id}</p>
                      <p className="text-xs text-muted">{o.date}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="font-medium">{o.customer}</p>
                      <p className="text-xs text-muted">Pakej {o.pkg}</p>
                    </td>
                    <td className="px-3 py-3.5 text-muted">{o.template}</td>
                    <td className="px-3 py-3.5 text-right font-semibold tabular-nums">{o.amount}</td>
                    <td className="px-3 py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button type="button" aria-label="Pilihan" className="rounded-md p-1 text-muted hover:bg-cream">
                        <Ellipsis className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Template popular */}
        <Card>
          <CardHeader title="Template Popular" subtitle="Bulan ini" action={<LinkText>Semua</LinkText>} />
          <ul className="space-y-4">
            {popularTemplates.map((t, i) => (
              <li key={t.name} className="flex items-center gap-3">
                <div
                  className={`flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-b ${t.tone} shadow-sm ring-1 ring-black/5`}
                >
                  <span className="font-serif text-xs font-semibold text-ink/70">{i + 1}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted">{t.category}</p>
                </div>
                <p className="text-right text-sm font-semibold tabular-nums">
                  {t.sold}
                  <span className="block text-[11px] font-normal text-muted">terjual</span>
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Majlis akan datang */}
      <Card>
        <CardHeader title="Majlis Akan Datang" subtitle="Kad aktif dengan tarikh majlis terdekat" action={<LinkText>Kalendar</LinkText>} />
        <div className="grid gap-4 md:grid-cols-3">
          {upcomingEvents.map((e) => (
            <div key={e.title} className="flex gap-4 rounded-xl border border-line p-4">
              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-gold-50 py-2 text-gold-800">
                <span className="font-serif text-2xl font-semibold leading-none">{e.day}</span>
                <span className="text-[11px] font-medium uppercase">{e.month}</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">{e.title}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <MapPin className="size-3" />
                  <span className="truncate">{e.place}</span>
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <CalendarDays className="size-3" />
                  {e.rsvp} RSVP diterima
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
