import Image from "next/image";
import { METHOD_LABEL } from "@/components/customer/order-status";
import { fmtDateTime } from "@/lib/format";
import { durationLabel, fmtRM2 } from "@/lib/packages";
import type { Settings } from "@/lib/settings-schema";

export type ReceiptOrder = {
  orderNo: string | null;
  status: string;
  paidAt: Date | null;
  packageName: string | null;
  activeDays: number | null;
  cardTitle: string | null;
  templateName: string | null;
  cardSlug: string | null;
  subtotalCents: number;
  taxRate: number;
  taxCents: number;
  amountCents: number;
  paymentMethod: string | null;
  paymentRef: string | null;
  paymentProvider: string | null;
  buyer: { name: string; email: string; phone: string | null };
};

// Resit rasmi (dipakai oleh pelanggan & pentadbir). Boleh dicetak / disimpan sebagai PDF.
export function Receipt({ o, biz }: { o: ReceiptOrder; biz: Settings["perniagaan"] }) {
  return (
    <article className="receipt rounded-3xl bg-white p-8 ring-1 ring-line sm:p-12 print:rounded-none print:p-0 print:ring-0">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-8">
        <div className="flex items-center gap-3">
          <Image src="/kotakia-logo.png" alt="" width={44} height={44} />
          <div>
            <p className="font-serif text-2xl font-semibold">{biz.namaJenama}</p>
            {biz.namaSyarikat && (
              <p className="text-xs text-muted">
                {biz.namaSyarikat}
                {biz.noSsm && ` (${biz.noSsm})`}
              </p>
            )}
            {biz.alamat && <p className="max-w-xs text-xs whitespace-pre-line text-muted">{biz.alamat}</p>}
            {(biz.emelSokongan || biz.telefon) && <p className="text-xs text-muted">{[biz.emelSokongan, biz.telefon].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold tracking-[0.3em] text-gold-700 uppercase">Resit rasmi</p>
          <p className="mt-1 font-mono text-lg font-semibold">{o.orderNo}</p>
          <p className="text-sm text-muted">{fmtDateTime(o.paidAt)}</p>
          {o.status === "refunded" && <p className="mt-1 text-sm font-semibold text-red-600">DIPULANGKAN</p>}
        </div>
      </header>

      <section className="grid gap-6 py-8 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Dibayar oleh</p>
          <p className="mt-1.5 font-semibold">{o.buyer.name}</p>
          <p className="text-sm text-muted">{o.buyer.email}</p>
          {o.buyer.phone && <p className="text-sm text-muted">{o.buyer.phone}</p>}
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Pembayaran</p>
          <p className="mt-1.5 font-semibold">{METHOD_LABEL[o.paymentMethod ?? ""] ?? "-"}</p>
          <p className="font-mono text-sm text-muted">{o.paymentRef}</p>
          {o.paymentProvider === "dummy" && <p className="mt-1 text-xs font-semibold text-amber-700">Bayaran simulasi (ujian)</p>}
        </div>
      </section>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-y border-line text-left text-xs text-muted">
            <th className="py-3 font-medium">Perkara</th>
            <th className="py-3 text-right font-medium">Kuantiti</th>
            <th className="py-3 text-right font-medium">Amaun</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-line align-top">
            <td className="py-4">
              <p className="font-semibold">Kad jemputan digital: Pakej {o.packageName}</p>
              <p className="text-muted">{o.cardTitle}</p>
              <p className="text-xs text-muted">
                Template: {o.templateName} · kotakia.my/k/{o.cardSlug}
                {o.activeDays ? ` · aktif ${durationLabel(o.activeDays)}` : ""}
              </p>
            </td>
            <td className="py-4 text-right">1</td>
            <td className="py-4 pl-3 text-right whitespace-nowrap tabular-nums">{fmtRM2(o.subtotalCents)}</td>
          </tr>
        </tbody>
      </table>

      <dl className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subjumlah</dt>
          <dd className="tabular-nums">{fmtRM2(o.subtotalCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">SST {o.taxRate / 100}%</dt>
          <dd className="tabular-nums">{fmtRM2(o.taxCents)}</dd>
        </div>
        <div className="flex justify-between border-t-2 border-ink pt-3 text-lg font-bold">
          <dt>Jumlah dibayar</dt>
          <dd className="tabular-nums">{fmtRM2(o.amountCents)}</dd>
        </div>
      </dl>

      <footer className="mt-12 border-t border-line pt-6 text-center text-xs text-muted">
        Terima kasih kerana memilih {biz.namaJenama}. Resit ini dijana oleh komputer dan tidak memerlukan tandatangan.
      </footer>
    </article>
  );
}
