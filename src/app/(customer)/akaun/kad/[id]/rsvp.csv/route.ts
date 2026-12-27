import { getCustomer, getMyCard } from "@/lib/customer";

// Muat turun senarai RSVP (CSV, boleh dibuka dalam Excel). Hanya pemilik kad.
export async function GET(_req: Request, ctx: RouteContext<"/akaun/kad/[id]/rsvp.csv">) {
  if (!(await getCustomer())) return new Response("Tidak dibenarkan", { status: 401 });
  const { id } = await ctx.params;
  const card = await getMyCard(id);
  if (!card) return new Response("Kad tidak ditemui", { status: 404 });

  // Elak suntikan formula Excel (=, +, -, @) dan escape petikan
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const time = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "short", timeStyle: "short" });
  const lines = [
    ["Nama", "Status", "Bilangan orang", "Telefon", "Mesej", "Masa"].map(cell).join(","),
    ...card.rsvps.map((r) => [r.name, r.attending ? "Hadir" : "Tidak hadir", r.attending ? r.pax : 0, r.phone, r.message, time.format(r.at)].map(cell).join(",")),
  ];
  const name = `rsvp-${card.slug}.csv`;
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
