import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { GatewaySim } from "@/components/customer/payment";
import { METHOD_LABEL } from "@/components/customer/order-status";
import { getMyOrder } from "@/lib/customer";
import { fmtRM2 } from "@/lib/packages";

export const metadata: Metadata = { title: "Gerbang Pembayaran (Simulasi)" };

// Gerbang pembayaran SIMULASI untuk ujian aliran tempahan. Tiada wang sebenar,
// tiada maklumat bank atau kad diminta. Dimatikan apabila PAYMENT_MODE=live.
export default async function GatewayPage({ params }: PageProps<"/akaun/pesanan/[id]/gerbang">) {
  const { id } = await params;
  const o = await getMyOrder(id);
  if (!o) notFound();
  if (o.status !== "pending" || o.paymentProvider !== "dummy") redirect(`/akaun/pesanan/${o.id}`);

  return (
    <div className="mx-auto max-w-md py-4">
      <div className="overflow-clip rounded-3xl bg-white shadow-2xl ring-1 shadow-ink/10 ring-line">
        <div className="flex items-center gap-2 bg-amber-400 px-5 py-2.5 text-sm font-bold text-amber-950">
          <FlaskConical className="size-4" /> MOD SIMULASI · tiada wang sebenar
        </div>
        <div className="p-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">Gerbang pembayaran ujian</p>
          <p className="mt-4 text-sm text-muted">Bayaran kepada</p>
          <p className="font-semibold">Kotakia</p>
          <div className="mt-5 rounded-2xl bg-cream p-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Pesanan</span>
              <span className="font-mono">{o.orderNo}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm">
              <span className="text-muted">Kaedah</span>
              <span>{METHOD_LABEL[o.paymentMethod ?? ""] ?? "-"}</span>
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
              <span className="text-sm text-muted">Jumlah</span>
              <span className="text-3xl font-bold tabular-nums">{fmtRM2(o.amountCents)}</span>
            </div>
          </div>
          <p className="my-5 text-sm text-muted">Pilih keputusan bayaran untuk menguji aliran tempahan:</p>
          <GatewaySim orderId={o.id} />
        </div>
      </div>
    </div>
  );
}
