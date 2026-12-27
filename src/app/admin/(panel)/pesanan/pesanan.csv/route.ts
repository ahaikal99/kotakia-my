import { getAdmin } from "@/lib/auth";
import { listOrders } from "@/lib/admin-data";
import { orderStatusMeta } from "@/components/admin/status-badge";
import { methodLabel, providerLabel } from "@/lib/payment-labels";

// Eksport senarai pesanan (CSV, boleh dibuka dalam Excel). Pentadbir sahaja.
export async function GET() {
  if (!(await getAdmin())) return new Response("Tidak dibenarkan", { status: 401 });
  const rows = await listOrders();
  // Elak suntikan formula Excel (=, +, -, @) dan escape petikan
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "short", timeStyle: "short" });
  const lines = [
    ["No. pesanan", "Tarikh", "Status", "Pelanggan", "Emel", "Kad", "Pautan", "Template", "Pakej", "Kaedah", "Penyedia", "Rujukan", "Jumlah (RM)", "Dibayar pada"].map(cell).join(","),
    ...rows.map((o) =>
      [
        o.orderNo,
        time.format(o.createdAt),
        orderStatusMeta[o.status].label,
        o.customerName,
        o.customerEmail,
        o.cardTitle,
        o.cardSlug,
        o.templateName,
        o.packageName,
        methodLabel(o.paymentMethod),
        o.paymentProvider ? providerLabel(o.paymentProvider) : "",
        o.paymentRef,
        (o.amountCents / 100).toFixed(2),
        o.paidAt ? time.format(o.paidAt) : "",
      ]
        .map((v, i) => (i === 12 ? `"${v}"` : cell(v)))
        .join(","),
    ),
  ];
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pesanan-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
