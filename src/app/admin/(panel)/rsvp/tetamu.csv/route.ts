import { getAdmin } from "@/lib/auth";
import { listRsvpsAdmin } from "@/lib/admin-data";

// Eksport senarai tetamu RSVP (semua kad atau satu kad: ?kad=<id>). Pentadbir sahaja.
export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Tidak dibenarkan", { status: 401 });
  const kad = new URL(req.url).searchParams.get("kad");
  const rows = (await listRsvpsAdmin()).filter((r) => !kad || r.cardId === kad);
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "short", timeStyle: "short" });
  const lines = [
    ["Kad", "Pautan", "Nama", "Telefon", "Status", "Bilangan orang", "Mesej", "Masa"].map(cell).join(","),
    ...rows.map((r) => [r.cardTitle, r.cardSlug, r.name, r.phone, r.attending ? "Hadir" : "Tidak hadir", r.attending ? r.pax : 0, r.message, time.format(r.createdAt)].map(cell).join(",")),
  ];
  const name = kad && rows[0] ? `rsvp-${rows[0].cardSlug}` : "rsvp-semua";
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
