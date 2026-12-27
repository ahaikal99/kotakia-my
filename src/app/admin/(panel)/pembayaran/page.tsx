import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download, FlaskConical, ListChecks, Receipt, Settings2, ShieldCheck } from "lucide-react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { AwaitingList, TransactionsTable } from "@/components/admin/payments-board";
import { SettingsForm } from "@/components/admin/settings-form";
import { listAwaitingBank, listPayments, paymentStats } from "@/lib/admin-payments";
import { fmtRM2 } from "@/lib/packages";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Pembayaran · Ecard Kotakia" };

const TABS = [
  { key: "transaksi", label: "Transaksi", icon: Receipt },
  { key: "pengesahan", label: "Menunggu pengesahan", icon: ListChecks },
  { key: "tetapan", label: "Tetapan", icon: Settings2 },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function PaymentsPage({ searchParams }: PageProps<"/admin/pembayaran">) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Jualan"
        title="Pembayaran"
        description="Transaksi pelanggan, pengesahan pindahan bank, pulangan dan kaedah bayaran."
        actions={
          <a href="/admin/pembayaran/transaksi.csv" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-gold-300">
            <Download className="size-4" /> Eksport CSV
          </a>
        }
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-white" />}>
        <PaymentsView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PaymentsView({ searchParams }: { searchParams: PageProps<"/admin/pembayaran">["searchParams"] }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === raw) ? (raw as Tab) : "transaksi";
  const s = await paymentStats();
  const change = s.prevNet ? Math.round(((s.net - s.prevNet) / Math.abs(s.prevNet)) * 100) : null;

  return (
    <div className="space-y-6">
      {s.mode === "dummy" ? (
        <p className="flex items-start gap-3 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100">
          <FlaskConical className="mt-0.5 size-5 shrink-0" />
          <span>
            <strong>Mod simulasi aktif.</strong> Bayaran FPX, kad dan e-Dompet menggunakan gerbang ujian (tiada wang sebenar). Tetapkan{" "}
            <code className="rounded bg-white/70 px-1">PAYMENT_MODE=live</code> dalam fail env dan sambungkan gerbang sebenar sebelum dilancarkan.
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-800 ring-1 ring-emerald-100">
          <ShieldCheck className="size-5 shrink-0" /> Mod langsung: bayaran simulasi dimatikan.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile
          label="Hasil bersih bulan ini"
          value={fmtRM2(s.net)}
          note={change == null ? "Tiada data bulan lepas" : `${change >= 0 ? "+" : ""}${change}% berbanding bulan lepas`}
        />
        <SummaryTile label="Bayaran berjaya" value={s.success.toLocaleString("ms-MY")} note={`${fmtRM2(s.gross)} kasar bulan ini`} />
        <SummaryTile
          label="Kadar kejayaan"
          value={s.successRate == null ? "-" : `${s.successRate}%`}
          note={`${s.failed.toLocaleString("ms-MY")} bayaran gagal bulan ini`}
        />
        <SummaryTile
          label="Menunggu pengesahan"
          value={s.awaiting.toLocaleString("ms-MY")}
          note={s.awaiting ? `${fmtRM2(s.awaitingSum)} pindahan bank` : `${s.refundCount} pulangan bulan ini (${fmtRM2(s.refunds)})`}
        />
      </div>

      <nav aria-label="Bahagian pembayaran" className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Link
              key={t.key}
              href={`/admin/pembayaran?tab=${t.key}`}
              aria-current={active ? "page" : undefined}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm transition ${
                active ? "border-gold-500 font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              <t.icon className={`size-4 ${active ? "text-gold-600" : ""}`} />
              {t.label}
              {t.key === "pengesahan" && s.awaiting > 0 && (
                <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[10px] font-semibold text-ink">{s.awaiting}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <TabContent tab={tab} />
    </div>
  );
}

async function TabContent({ tab }: { tab: Tab }) {
  if (tab === "pengesahan") return <AwaitingList rows={await listAwaitingBank()} />;
  if (tab === "tetapan") {
    const settings = await getSettings();
    return (
      <div className="max-w-3xl">
        <SettingsForm
          settingsKey="pembayaran"
          initial={settings.pembayaran}
          title="Kaedah Pembayaran"
          description="Pilih kaedah yang dipaparkan kepada pelanggan semasa membayar."
        />
      </div>
    );
  }
  return <TransactionsTable rows={await listPayments()} />;
}
