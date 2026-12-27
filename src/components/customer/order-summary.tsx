import { fmtRM2 } from "@/lib/packages";
import type { MyOrder } from "@/lib/customer";

// Ringkasan harga pesanan (dipakai di halaman bayar, butiran & resit)
export function OrderTotals({ o }: { o: Pick<MyOrder, "packageName" | "subtotalCents" | "taxRate" | "taxCents" | "amountCents"> }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted">Pakej {o.packageName}</dt>
        <dd className="tabular-nums">{fmtRM2(o.subtotalCents)}</dd>
      </div>
      {o.taxCents > 0 && (
        <div className="flex justify-between gap-4">
          <dt className="text-muted">SST {o.taxRate / 100}%</dt>
          <dd className="tabular-nums">{fmtRM2(o.taxCents)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4 border-t border-line pt-3 text-base font-bold">
        <dt>Jumlah</dt>
        <dd className="tabular-nums">{fmtRM2(o.amountCents)}</dd>
      </div>
    </dl>
  );
}
