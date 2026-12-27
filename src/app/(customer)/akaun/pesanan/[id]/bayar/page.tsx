import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Info, Lock } from "lucide-react";
import { Card } from "@/components/admin/card";
import { OrderTotals } from "@/components/customer/order-summary";
import { PayForm } from "@/components/customer/payment";
import { Steps } from "@/components/customer/steps";
import { getMyOrder } from "@/lib/customer";
import { fmtRM2 } from "@/lib/packages";
import { enabledMethods } from "@/lib/payments";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Pembayaran" };

export default async function PayPage({ params, searchParams }: PageProps<"/akaun/pesanan/[id]/bayar">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [o, settings] = await Promise.all([getMyOrder(id), readSettings()]);
  if (!o) notFound();
  if (o.status !== "pending" && o.status !== "failed") redirect(`/akaun/pesanan/${o.id}`);
  const methods = enabledMethods(settings.pembayaran);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Steps current={3} />
      <Link href={`/akaun/pesanan/${o.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Butiran pesanan
      </Link>
      <h1 className="font-serif text-4xl font-semibold">Pembayaran</h1>
      {sp.batal === "1" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100">
          <Info className="size-5 shrink-0" /> Bayaran dibatalkan. Anda boleh cuba semula bila-bila masa.
        </p>
      )}
      {o.status === "failed" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700 ring-1 ring-red-100">
          <Info className="size-5 shrink-0" /> Bayaran sebelum ini gagal. Tiada caj dikenakan. Sila cuba semula.
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
        {methods.length ? (
          <PayForm orderId={o.id} total={fmtRM2(o.amountCents)} initial={o.paymentMethod} methods={methods} />
        ) : (
          <p role="status" className="self-start rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-800 ring-1 ring-amber-100">
            Pembayaran dalam talian belum dibuka. Sila hubungi kami untuk melengkapkan pesanan {o.orderNo}.
          </p>
        )}
        <Card className="md:self-start">
          <p className="font-mono text-xs text-muted">{o.orderNo}</p>
          <p className="mt-1 font-semibold">{o.cardTitle}</p>
          <p className="text-sm text-muted">
            {o.templateName} · kotakia.my/k/{o.cardSlug}
          </p>
          <div className="mt-5">
            <OrderTotals o={o} />
          </div>
          <p className="mt-5 flex items-center gap-1.5 text-xs text-muted">
            <Lock className="size-3.5" /> Pembayaran diproses secara selamat
          </p>
        </Card>
      </div>
    </div>
  );
}
