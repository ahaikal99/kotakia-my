import { getAdmin } from "@/lib/auth";
import { listCustomers } from "@/lib/admin-data";

// Eksport senarai pelanggan (CSV). Pentadbir sahaja.
export async function GET() {
  if (!(await getAdmin())) return new Response("Tidak dibenarkan", { status: 401 });
  const rows = await listCustomers();
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "short" });
  const lines = [
    ["Nama", "Emel", "Telefon", "Status", "Pesanan", "Kad", "Perbelanjaan (RM)", "Daftar"].map(cell).join(","),
    ...rows.map((c) =>
      [c.name, c.email, c.phone, c.isActive ? "Aktif" : "Disekat", c.orderCount, c.cardCount, (c.spentCents / 100).toFixed(2), time.format(c.createdAt)].map(cell).join(","),
    ),
  ];
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pelanggan-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
