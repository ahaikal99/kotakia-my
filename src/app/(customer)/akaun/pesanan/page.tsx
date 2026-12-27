import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { Card, PageHeader } from "@/components/admin/card";
import { StatusBadge } from "@/components/admin/status-badge";
import { contactLink, listMyOrders, requireCustomer } from "@/lib/customer";
import { fmtDate } from "@/lib/format";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Pesanan" };

const rm = (cents: number) => `RM ${(cents / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function OrdersPage() {
  const [me, orders, settings] = await Promise.all([requireCustomer(), listMyOrders(), readSettings()]);
  const prefix = settings.pesanan.prefixNoPesanan;
  const help = await contactLink(`Salam, saya ${me.name} (${me.email}) ada pertanyaan tentang pesanan saya.`);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Akaun saya" title="Pesanan" description="Sejarah tempahan dan pembayaran anda." />
      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-cream text-muted ring-1 ring-line">
            <Receipt className="size-6" />
          </span>
          <h2 className="mt-5 font-serif text-3xl font-semibold">Tiada pesanan lagi</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Pesanan dan resit pembayaran anda akan dipaparkan di sini.</p>
        </div>
      ) : (
        <Card flush>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-mono text-sm font-semibold">
                    {prefix}
                    {o.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="text-sm text-muted">
                    {o.packageName ? `Pakej ${o.packageName}` : "Kad jemputan digital"} · {fmtDate(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge status={o.status} />
                  <p className="w-24 text-right font-semibold tabular-nums">{rm(o.amountCents)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <p className="text-center text-sm text-muted">
        Ada pertanyaan tentang pesanan?{" "}
        <a href={help} className="font-semibold text-gold-700 hover:underline">
          Hubungi kami
        </a>
      </p>
    </div>
  );
}
