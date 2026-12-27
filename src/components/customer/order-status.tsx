import { Pill, type PillTone } from "@/components/admin/card";

export type OrderStatusKey = "pending" | "paid" | "failed" | "refunded" | "cancelled";

export const ORDER_STATUS: Record<OrderStatusKey, { label: string; tone: PillTone }> = {
  pending: { label: "Menunggu bayaran", tone: "amber" },
  paid: { label: "Dibayar", tone: "green" },
  failed: { label: "Bayaran gagal", tone: "red" },
  refunded: { label: "Dipulangkan", tone: "stone" },
  cancelled: { label: "Dibatalkan", tone: "stone" },
};

export function OrderStatus({ status }: { status: OrderStatusKey }) {
  const s = ORDER_STATUS[status];
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

export const METHOD_LABEL: Record<string, string> = {
  fpx: "Perbankan dalam talian",
  kad: "Kad debit / kredit",
  ewallet: "e-Dompet",
  bank: "Pindahan bank",
  manual: "Bayaran manual",
};
