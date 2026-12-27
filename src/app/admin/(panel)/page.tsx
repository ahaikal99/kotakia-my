import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, CalendarDays, ChevronRight, Download, MapPin, Plus, Sparkles } from "lucide-react";
import { Card, CardHeader } from "@/components/admin/card";
import { SalesChart } from "@/components/admin/sales-chart";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";
import { dashboardData } from "@/lib/admin-data";
import { getAdmin } from "@/lib/auth";
import { previewValues } from "@/lib/customer";
import { fontsFor } from "@/lib/design-fonts";
import { fmtDateTime } from "@/lib/format";
import { rm2 } from "@/lib/payment-labels";

export const metadata: Metadata = { title: "Dashboard · Ecard Kotakia" };

const todayFmt = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const dayFmt = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", day: "numeric" });
const monFmt = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", month: "short" });
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / Math.abs(prev)) * 100) : null);
const LinkText = ({ href, children }: { href: Route; children: React.ReactNode }) => (
  <Link href={href} className="text-xs font-semibold text-gold-700 hover:underline">
    {children}
  </Link>
);

export default function AdminDashboard() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-2xl bg-white" />}>
        <DashboardView />
      </Suspense>
    </div>
  );
}

async function DashboardView() {
  const [admin, d] = await Promise.all([getAdmin(), dashboardData()]);
  const fonts = await fontsFor(d.popular.flatMap((t) => (t.preview ? [t.preview.canvas] : [])));
  const k = d.kpi;
  const yearTotal = d.monthly.reduce((a, m) => a + m.value, 0);
  const firstName = admin?.name.split(" ")[0] ?? "Admin";

  return (
    <>
      <PreviewFonts fonts={fonts} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{todayFmt.format(new Date())}</p>
          <h1 className="font-serif text-4xl font-semibold">Selamat datang, {firstName}</h1>
        </div>
        <div className="flex gap-2">
          <a href="/admin/pembayaran/transaksi.csv" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium hover:border-gold-300">
            <Download className="size-4" /> Muat Turun Laporan
          </a>
          <Link href="/admin/editor" className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
            <Plus className="size-4 text-gold-400" />
            Design Baru
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hasil bulan ini" value={rm2(k.revenue)} change={pct(k.revenue, k.revenuePrev)} note="berbanding bulan lepas" />
        <StatCard label="Bayaran diterima" value={k.ordersPaid.toLocaleString("ms-MY")} change={pct(k.ordersPaid, k.ordersPaidPrev)} note="pesanan dibayar bulan ini" />
        <StatCard label="Kad diterbitkan" value={k.liveCards.toLocaleString("ms-MY")} change={null} note={`daripada ${k.cardsTotal} kad`} />
        <StatCard label="Pelanggan" value={k.customers.toLocaleString("ms-MY")} change={pct(k.customersNew, k.customersPrev)} note={`${k.customersNew} baharu bulan ini`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Jualan Bulanan" subtitle={`Hasil bersih 12 bulan terakhir: ${rm2(yearTotal)}`} action={<LinkText href="/admin/pembayaran">Transaksi</LinkText>} />
          <SalesChart data={d.monthly} />
        </Card>

        <div className="pattern-diamond relative flex flex-col justify-between overflow-hidden rounded-2xl bg-ink p-6 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-2.5 py-1 text-xs font-medium text-gold-300">
              <Sparkles className="size-3.5" />
              Studio Design
            </span>
            <h3 className="mt-4 font-serif text-3xl font-semibold leading-tight">Cipta template kad jemputan baru</h3>
            <p className="mt-2 text-sm text-white/60">Seret, lepas dan susun elemen dengan editor canvas. Tandakan medan yang pelanggan boleh isi.</p>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              [d.templates.total, "Template"],
              [d.templates.categories, "Kategori"],
              [d.templates.drafts, "Draf"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-white/5 py-3">
                <p className="font-serif text-2xl font-semibold text-gold-300">{n}</p>
                <p className="text-[11px] text-white/50">{l}</p>
              </div>
            ))}
          </div>
          <Link href="/admin/editor" className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-400 py-3 text-sm font-semibold text-ink hover:bg-gold-300">
            Buka Editor
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="pb-2 xl:col-span-2" flush>
          <div className="px-6 pt-6">
            <CardHeader title="Pesanan Terkini" subtitle="5 pesanan terbaru" action={<LinkText href="/admin/pesanan">Lihat semua</LinkText>} />
          </div>
          {d.recent.length === 0 ? (
            <p className="px-6 pb-8 pt-2 text-sm text-muted">Belum ada pesanan.</p>
          ) : (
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
                  {d.recent.map((o) => (
                    <tr key={o.id} className="hover:bg-cream/50">
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <Link href={`/admin/pesanan/${o.id}`} className="font-mono text-[13px] font-medium hover:text-gold-700">
                          {o.orderNo}
                        </Link>
                        <p className="text-xs text-muted">{fmtDateTime(o.createdAt)}</p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium">{o.customerName}</p>
                        <p className="text-xs text-muted">Pakej {o.packageName ?? "-"}</p>
                      </td>
                      <td className="px-3 py-3.5 text-muted">{o.templateName ?? "-"}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums">{rm2(o.amountCents)}</td>
                      <td className="px-3 py-3.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link href={`/admin/pesanan/${o.id}`} aria-label={`Lihat ${o.orderNo}`} className="inline-flex rounded-md p-1 text-muted hover:bg-cream">
                          <ChevronRight className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Template Popular" subtitle="Mengikut pesanan dibayar" action={<LinkText href="/admin/template">Semua</LinkText>} />
          {d.popular.length === 0 ? (
            <p className="text-sm text-muted">Belum ada jualan.</p>
          ) : (
            <ul className="space-y-4">
              {d.popular.map((t) => (
                <li key={t.id} className="flex items-center gap-3">
                  <div className="aspect-[9/16] w-10 shrink-0 overflow-clip rounded-md bg-gold-50 shadow-sm ring-1 ring-black/5">
                    <TemplatePreview preview={t.preview} thumb={t.thumb} fonts={fonts} sample={previewValues({})} alt="" className="size-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-muted">{t.category ?? "Tanpa kategori"}</p>
                  </div>
                  <p className="text-right text-sm font-semibold tabular-nums">
                    {t.sold}
                    <span className="block text-[11px] font-normal text-muted">terjual</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Majlis Akan Datang" subtitle="Kad diterbitkan dengan tarikh majlis terdekat" action={<LinkText href="/admin/kad-aktif">Semua kad</LinkText>} />
        {d.upcoming.length === 0 ? (
          <p className="text-sm text-muted">Tiada majlis akan datang.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {d.upcoming.map((e) => (
              <a key={e.id} href={`/k/${e.slug}`} target="_blank" rel="noreferrer" className="flex gap-4 rounded-xl border border-line p-4 transition hover:border-gold-300">
                <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-gold-50 py-2 text-gold-800">
                  <span className="font-serif text-2xl font-semibold leading-none">{dayFmt.format(e.eventAt)}</span>
                  <span className="text-[11px] font-medium uppercase">{monFmt.format(e.eventAt)}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-snug">{e.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <MapPin className="size-3 shrink-0" />
                    <span className="truncate">{e.venue || "Lokasi belum diisi"}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <CalendarDays className="size-3" />
                    {e.pax} tetamu sahkan hadir
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
