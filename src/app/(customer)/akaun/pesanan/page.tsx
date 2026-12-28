import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { Card } from "@/components/admin/card";
import { PageHeader } from "@/components/customer/ui";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { OrderStatus } from "@/components/customer/order-status";
import { fmtRM2 } from "@/lib/packages";
import { contactLink, listMyOrders, requireCustomer } from "@/lib/customer";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Pesanan" };

export default async function OrdersPage() {
  const [me, orders] = await Promise.all([requireCustomer(), listMyOrders()]);
  const help = await contactLink(`Salam, saya ${me.name} (${me.email}) ada pertanyaan tentang pesanan saya.`);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Akaun saya"
        title="Pesanan"
        description="Sejarah tempahan, pembayaran dan resit anda."
        actions={
          <Link href="/akaun/tempah" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
            + Tempah kad
          </Link>
        }
      />
      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-cream text-muted ring-1 ring-line">
            <Receipt className="size-6" />
          </span>
          <h2 className="mt-5 font-serif text-3xl font-semibold">Tiada pesanan lagi</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">Pesanan dan resit pembayaran anda akan dipaparkan di sini.</p>
          <Link href="/akaun/tempah" className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-ink-soft">
            Tempah kad pertama
          </Link>
        </div>
      ) : (
        <Card flush>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/akaun/pesanan/${o.id}`} className="group flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-cream/60">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold">{o.orderNo ?? o.id.slice(0, 8).toUpperCase()}</p>
                    <p className="truncate text-sm">{o.cardTitle ?? "Kad jemputan digital"}</p>
                    <p className="text-xs text-muted">
                      {o.packageName ? `Pakej ${o.packageName}` : "Pakej"}
                      {o.templateName && ` · ${o.templateName}`} · {fmtDate(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <OrderStatus status={o.status} />
                    <p className="w-24 text-right font-semibold tabular-nums">{fmtRM2(o.amountCents)}</p>
                    <ChevronRight className="size-4 text-muted transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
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
