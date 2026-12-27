import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Ban, CalendarDays, CheckCircle2, Clock, CreditCard, ExternalLink, Mail, MessageCircle, Phone, Printer, RotateCcw, XCircle } from "lucide-react";
import { Card, CardHeader, Pill } from "@/components/admin/card";
import { OrderActions, OrderNote } from "@/components/admin/order-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";
import { getOrder, type AdminOrder } from "@/lib/admin-data";
import { fontsFor } from "@/lib/design-fonts";
import { fmtDate, fmtDateTime, fmtEvent, waLink } from "@/lib/format";
import { durationLabel } from "@/lib/packages";
import { methodLabel, PAY_KIND, PAY_STATUS, providerLabel, rm2 } from "@/lib/payment-labels";

export const metadata: Metadata = { title: "Butiran Pesanan · Ecard Kotakia" };

export default function OrderDetailPage({ params }: PageProps<"/admin/pesanan/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/admin/pesanan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" />
        Kembali ke senarai pesanan
      </Link>
      <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-2xl bg-white" />}>
        <OrderView params={params} />
      </Suspense>
    </div>
  );
}

async function OrderView({ params }: { params: PageProps<"/admin/pesanan/[id]">["params"] }) {
  const { id } = await params;
  const o = await getOrder(id);
  if (!o) notFound();
  const fonts = o.card?.preview ? await fontsFor([o.card.preview.canvas]) : [];
  const wa = waLink(o.customerPhone, `Salam ${o.customerName}, berkenaan pesanan ${o.orderNo ?? ""} di Kotakia.`);
  const paidLike = o.status === "paid" || o.status === "refunded";

  return (
    <>
      <PreviewFonts fonts={fonts} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-mono text-3xl font-semibold">{o.orderNo ?? o.id.slice(0, 8)}</h1>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-1 text-sm text-muted">Dibuat pada {fmtDateTime(o.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {paidLike && (
            <Link href={`/admin/pesanan/${o.id}/resit`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-gold-300">
              <Printer className="size-4" /> Cetak Resit
            </Link>
          )}
          <OrderActions orderId={o.id} orderNo={o.orderNo ?? ""} status={o.status} amount={rm2(o.amountCents)} hasCard={!!o.cardId} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Ringkasan Pesanan" />
            <ul className="divide-y divide-line text-sm">
              <li className="flex justify-between gap-4 pb-3">
                <div>
                  <p className="font-medium">Pakej {o.packageName ?? "-"}</p>
                  <p className="text-xs text-muted">
                    Template: {o.templateName ?? "dipadam"}
                    {o.activeDays ? ` · aktif ${durationLabel(o.activeDays)}` : ""}
                    {` · ${o.maxGuests ? `${o.maxGuests.toLocaleString("ms-MY")} tetamu` : "tanpa had tetamu"}`}
                  </p>
                </div>
                <span className="tabular-nums">{rm2(o.subtotalCents)}</span>
              </li>
            </ul>
            <dl className="mt-3 space-y-2 border-t border-line pt-4 text-sm">
              <Row label="Subjumlah" value={rm2(o.subtotalCents)} />
              <Row label={`SST ${o.taxRate / 100}%`} value={rm2(o.taxCents)} />
              <div className="flex items-center justify-between border-t border-line pt-3">
                <dt className="font-semibold">Jumlah</dt>
                <dd className="font-serif text-3xl font-semibold">{rm2(o.amountCents)}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Maklumat Bayaran" />
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <Info label="Kaedah" value={methodLabel(o.paymentMethod)} />
              <Info label="Penyedia" value={o.paymentProvider ? providerLabel(o.paymentProvider) : "-"} />
              <Info label="No. rujukan" value={o.paymentRef ?? "-"} mono />
              <Info label="Tarikh bayaran" value={fmtDateTime(o.paidAt) ?? "-"} />
            </dl>
            {o.payments.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Transaksi</p>
                <ol className="divide-y divide-line rounded-xl border border-line">
                  {o.payments.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {PAY_KIND[p.kind]} · {methodLabel(p.method)}
                          {p.provider === "dummy" && <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">SIMULASI</span>}
                        </p>
                        <p className="text-xs text-muted">
                          {fmtDateTime(p.completedAt ?? p.createdAt)}
                          {p.ref && ` · ${p.ref}`}
                          {p.actorName && ` · oleh ${p.actorName}`}
                        </p>
                        {p.note && <p className="mt-0.5 text-xs text-muted">&ldquo;{p.note}&rdquo;</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`font-semibold tabular-nums ${p.kind === "refund" ? "text-red-600" : ""}`}>
                          {p.kind === "refund" ? "−" : ""}
                          {rm2(p.amountCents)}
                        </span>
                        <Pill tone={PAY_STATUS[p.status].tone}>{PAY_STATUS[p.status].label}</Pill>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Kad Jemputan"
              action={
                o.cardId && o.card?.isPublished ? (
                  <a href={`/k/${o.cardSlug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:underline">
                    Buka kad <ExternalLink className="size-3" />
                  </a>
                ) : undefined
              }
            />
            {o.card ? (
              <div className="flex gap-4">
                <div className="aspect-[9/16] w-24 shrink-0 overflow-clip rounded-lg bg-gold-50 ring-1 ring-line">
                  <TemplatePreview preview={o.card.preview} thumb={o.card.thumb} fonts={fonts} sample={o.card.values} alt="" className="size-full" />
                </div>
                <dl className="grid flex-1 content-start gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                  <Info label="Tajuk" value={o.card.title || "-"} />
                  <Info label="Tarikh majlis" value={fmtEvent(o.card.startsAt) ?? "Belum ditetapkan"} />
                  <Info label="Pautan" value={`kotakia.my/k/${o.cardSlug}`} mono />
                  <Info label="Status kad" value={o.card.isPublished ? "Diterbitkan" : "Tidak diterbitkan"} />
                  <Info label="Lokasi" value={o.card.venue || "-"} />
                  <Info label="Tetamu hadir · ucapan" value={`${o.card.attending} orang · ${o.card.wishCount} ucapan`} />
                </dl>
              </div>
            ) : (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">
                Kad belum dicipta. Kad <span className="font-mono">kotakia.my/k/{o.cardSlug}</span> ({o.cardTitle}) diaktifkan secara automatik selepas bayaran diterima.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Pelanggan" />
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-gold-100 font-serif text-xl font-semibold text-gold-800">{o.customerName.charAt(0)}</span>
              <div className="min-w-0">
                <p className="truncate font-medium">{o.customerName}</p>
                <p className="text-xs text-muted">
                  Pelanggan sejak {fmtDate(o.customerSince)}
                  {!o.customerActive && <span className="ml-1 font-semibold text-red-600">· Disekat</span>}
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-muted">
                <Mail className="size-4 shrink-0" />
                <a href={`mailto:${o.customerEmail}`} className="truncate text-ink hover:text-gold-700">
                  {o.customerEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-muted">
                <Phone className="size-4 shrink-0" />
                <span className="text-ink">{o.customerPhone || "-"}</span>
              </li>
            </ul>
            <div className="mt-5 flex gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold hover:border-gold-300">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              )}
              <Link href={`/admin/pelanggan?cari=${encodeURIComponent(o.customerEmail)}`} className="inline-flex flex-1 items-center justify-center rounded-xl border border-line px-4 py-2.5 text-sm font-semibold hover:border-gold-300">
                Profil
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader title="Garis Masa" />
            <Timeline o={o} />
          </Card>

          <Card>
            <CardHeader title="Nota Dalaman" subtitle="Hanya dilihat oleh pentadbir" />
            <OrderNote key={o.adminNote ?? ""} orderId={o.id} initial={o.adminNote ?? ""} />
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-0.5 break-words font-medium ${mono ? "font-mono text-[13px]" : ""}`}>{value}</dd>
    </div>
  );
}

function Timeline({ o }: { o: AdminOrder }) {
  const steps: { icon: typeof Clock; title: string; time: string; tone: string }[] = [
    { icon: CreditCard, title: "Pesanan dibuat", time: fmtDateTime(o.createdAt) ?? "", tone: "bg-stone-100 text-stone-600" },
  ];
  for (const p of o.payments) {
    if (p.kind === "charge" && p.status === "failed")
      steps.push({ icon: XCircle, title: `Bayaran gagal (${methodLabel(p.method)})`, time: fmtDateTime(p.completedAt ?? p.createdAt) ?? "", tone: "bg-red-50 text-red-700" });
    if (p.kind === "charge" && p.status === "success") {
      steps.push({ icon: CheckCircle2, title: "Bayaran diterima", time: fmtDateTime(p.completedAt) ?? "", tone: "bg-emerald-50 text-emerald-700" });
      if (o.cardId) steps.push({ icon: CalendarDays, title: "Kad diaktifkan", time: fmtDateTime(p.completedAt) ?? "", tone: "bg-gold-50 text-gold-800" });
    }
    if (p.kind === "refund" && p.status === "success")
      steps.push({ icon: RotateCcw, title: "Wang dipulangkan", time: fmtDateTime(p.completedAt) ?? "", tone: "bg-stone-100 text-stone-600" });
  }
  if (o.status === "pending") steps.push({ icon: Clock, title: o.paymentMethod === "bank" ? "Menunggu pengesahan pindahan" : "Menunggu bayaran", time: "Belum diterima", tone: "bg-amber-50 text-amber-700" });
  if (o.status === "cancelled") steps.push({ icon: Ban, title: "Pesanan dibatalkan", time: fmtDateTime(o.cancelledAt) ?? "", tone: "bg-stone-100 text-stone-600" });

  return (
    <ol className="relative space-y-5">
      <span className="absolute bottom-3 left-4 top-3 w-px bg-line" />
      {steps.map((s, i) => {
        const Icon = s.icon;
        return (
          <li key={i} className="relative flex gap-3">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${s.tone}`}>
              <Icon className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium">{s.title}</p>
              <p className="text-xs text-muted">{s.time}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
