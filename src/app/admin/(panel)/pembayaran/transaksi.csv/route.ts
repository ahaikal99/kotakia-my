import { getAdmin } from "@/lib/auth";
import { listPayments } from "@/lib/admin-payments";
import { methodLabel, PAY_KIND, PAY_STATUS, providerLabel } from "@/lib/payment-labels";

// Eksport transaksi bayaran (CSV, boleh dibuka dalam Excel). Pentadbir sahaja.
export async function GET() {
  if (!(await getAdmin())) return new Response("Tidak dibenarkan", { status: 401 });
  const rows = await listPayments(10000);

  // Elak suntikan formula Excel (=, +, -, @) dan escape petikan
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "short", timeStyle: "short" });
  const money = (c: number) => (c / 100).toFixed(2);
  const lines = [
    ["Tarikh", "Jenis", "Status", "No. pesanan", "Pelanggan", "Emel", "Pakej", "Kaedah", "Penyedia", "Rujukan", "Amaun (RM)", "Catatan", "Oleh"].map(cell).join(","),
    ...rows.map((r) =>
      [
        time.format(r.completedAt ?? r.createdAt),
        PAY_KIND[r.kind],
        PAY_STATUS[r.status].label,
        r.orderNo,
        r.customerName,
        r.customerEmail,
        r.packageName,
        methodLabel(r.method),
        providerLabel(r.provider),
        r.ref,
        // Nombor biasa (bukan teks) supaya boleh dijumlahkan; pulangan bernilai negatif
        r.kind === "refund" ? `-${money(r.amountCents)}` : money(r.amountCents),
        r.note,
        r.actorName,
      ]
        .map((v, i) => (i === 10 ? `"${v}"` : cell(v)))
        .join(","),
    ),
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transaksi-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
