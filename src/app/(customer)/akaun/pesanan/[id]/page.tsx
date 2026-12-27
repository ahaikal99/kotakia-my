import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Clock, CreditCard, ExternalLink, Landmark, Pencil, Receipt, Undo2, XCircle } from "lucide-react";
import { Card, CardHeader } from "@/components/admin/card";
import { METHOD_LABEL, OrderStatus } from "@/components/customer/order-status";
import { OrderTotals } from "@/components/customer/order-summary";
import { CancelOrderButton } from "@/components/customer/payment";
import { Steps } from "@/components/customer/steps";
import { getMyOrder } from "@/lib/customer";
import { fmtDateTime } from "@/lib/format";
import { durationLabel, fmtRM2 } from "@/lib/packages";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Butiran Pesanan" };

export default async function OrderPage({ params, searchParams }: PageProps<"/akaun/pesanan/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [o, settings] = await Promise.all([getMyOrder(id), readSettings()]);
  if (!o) notFound();
  const open = o.status === "pending" || o.status === "failed";
  const awaitingBank = o.status === "pending" && o.paymentMethod === "bank";
  const bank = settings.pembayaran;

  const timeline = [
    { label: "Pesanan dibuat", at: o.createdAt, done: true },
    o.status === "cancelled"
      ? { label: "Pesanan dibatalkan", at: o.cancelledAt, done: true, bad: true }
      : o.status === "failed"
        ? { label: "Bayaran gagal", at: null, done: true, bad: true }
        : { label: awaitingBank ? "Menunggu pengesahan pindahan" : "Bayaran diterima", at: o.paidAt, done: o.status === "paid" || o.status === "refunded" },
    ...(o.status === "cancelled" ? [] : [{ label: "Kad diaktifkan", at: o.paidAt, done: !!o.cardId }]),
    ...(o.status === "refunded" ? [{ label: "Bayaran dipulangkan", at: o.refundedAt, done: true, bad: true }] : []),
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {sp.bayaran === "berjaya" && o.status === "paid" && <Steps current={4} />}
      <Link href="/akaun/pesanan" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Pesanan
      </Link>

      {sp.bayaran === "berjaya" && o.status === "paid" && (
        <div role="status" className="rounded-3xl bg-emerald-50 p-6 ring-1 ring-emerald-100">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-800">
            <CheckCircle2 className="size-6" /> Bayaran berjaya. Terima kasih!
          </p>
          <p className="mt-1 text-sm text-emerald-800/80">Kad anda sudah aktif. Langkah seterusnya: isi nama, tarikh dan lokasi majlis.</p>
          {o.cardId && (
            <Link href={`/akaun/kad/${o.cardId}/sunting`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
              <Pencil className="size-4" /> Isi maklumat kad sekarang
            </Link>
          )}
        </div>
      )}
      {sp.bayaran === "gagal" && o.status === "failed" && (
        <p role="alert" className="flex items-center gap-2 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700 ring-1 ring-red-100">
          <XCircle className="size-5 shrink-0" /> Bayaran tidak berjaya. Tiada caj dikenakan. Anda boleh cuba semula.
        </p>
      )}

      {awaitingBank && (
        <div role="status" className="rounded-3xl bg-white p-6 ring-1 ring-gold-200">
          <p className="flex items-center gap-2 text-lg font-semibold">
            <Landmark className="size-6 text-gold-600" /> Lengkapkan pindahan bank
          </p>
          <p className="mt-1 text-sm text-muted">
            Pindahkan jumlah tepat ke akaun di bawah dan gunakan nombor pesanan sebagai rujukan. Kad anda diaktifkan sebaik sahaja bayaran disahkan.
          </p>
          <dl className="mt-4 grid gap-3 rounded-2xl bg-cream p-4 text-sm sm:grid-cols-2">
            {[
              ["Bank", bank.namaBank],
              ["No. akaun", bank.noAkaun],
              ["Nama pemegang akaun", bank.namaPemegang],
              ["Jumlah", fmtRM2(o.amountCents)],
              ["Rujukan", o.orderNo ?? ""],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd className="mt-0.5 font-semibold break-words">{v}</dd>
              </div>
            ))}
          </dl>
          {bank.arahan && <p className="mt-3 text-sm whitespace-pre-line">{bank.arahan}</p>}
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
            <Clock className="size-3.5" /> Biasanya disahkan dalam masa 1 hari bekerja. Anda boleh tukar ke kaedah lain melalui &ldquo;Bayar sekarang&rdquo;.
          </p>
        </div>
      )}
      {o.status === "refunded" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-stone-100 px-5 py-4 text-sm text-stone-700">
          <Undo2 className="size-5 shrink-0" /> Bayaran pesanan ini telah dipulangkan{o.refundedAt ? ` pada ${fmtDateTime(o.refundedAt)}` : ""}.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-sm text-muted">{o.orderNo}</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold">{o.cardTitle ?? "Kad jemputan digital"}</h1>
          <div className="mt-2">
            <OrderStatus status={o.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {open && (
            <Link href={`/akaun/pesanan/${o.id}/bayar`} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
              <CreditCard className="size-4" /> {o.status === "failed" ? "Cuba bayar semula" : awaitingBank ? "Tukar kaedah bayaran" : "Bayar sekarang"}
            </Link>
          )}
          {o.status === "paid" && (
            <Link href={`/akaun/pesanan/${o.id}/resit`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-gold-300">
              <Receipt className="size-4" /> Lihat resit
            </Link>
          )}
          {o.cardId && (
            <Link href={`/akaun/kad/${o.cardId}`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-gold-300">
              <ExternalLink className="size-4" /> Urus kad
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
        <Card>
          <CardHeader title="Butiran" />
          <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            {[
              ["Template", o.templateName ?? "-"],
              ["Pakej", `${o.packageName ?? "-"}${o.activeDays ? ` · aktif ${durationLabel(o.activeDays)}` : ""}`],
              ["Pautan kad", `kotakia.my/k/${o.liveSlug ?? o.cardSlug}`],
              ["Had tetamu", o.maxGuests ? `${o.maxGuests.toLocaleString("ms-MY")} orang` : "Tanpa had"],
              ["Kaedah bayaran", o.paymentMethod ? METHOD_LABEL[o.paymentMethod] ?? o.paymentMethod : "-"],
              ["Rujukan bayaran", o.paymentRef ?? "-"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd className="mt-0.5 font-medium break-words">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t border-line pt-5">
            <OrderTotals o={o} />
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Status" />
            <ol className="space-y-4">
              {timeline.map((t) => (
                <li key={t.label} className="flex gap-3">
                  {t.done ? (
                    "bad" in t && t.bad ? <XCircle className="size-5 shrink-0 text-red-500" /> : <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="size-5 shrink-0 text-line" />
                  )}
                  <div>
                    <p className={`text-sm font-medium ${t.done ? "" : "text-muted"}`}>{t.label}</p>
                    {t.at && t.done && <p className="text-xs text-muted">{fmtDateTime(t.at)}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          {open && <CancelOrderButton orderId={o.id} />}
        </div>
      </div>
    </div>
  );
}
