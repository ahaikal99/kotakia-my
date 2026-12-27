import type { OrderStatus } from "@/lib/admin-mock";

export const orderStatusMeta: Record<OrderStatus, { label: string; cls: string; dot: string }> = {
  paid: { label: "Dibayar", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  pending: { label: "Menunggu", cls: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  failed: { label: "Gagal", cls: "bg-red-50 text-red-700", dot: "bg-red-500" },
  refunded: { label: "Dipulangkan", cls: "bg-stone-100 text-stone-600", dot: "bg-stone-400" },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = orderStatusMeta[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${s.cls}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
