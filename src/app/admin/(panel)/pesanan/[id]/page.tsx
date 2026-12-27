import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { Button, Card, CardHeader } from "@/components/admin/card";
import { StatusBadge } from "@/components/admin/status-badge";
import { orderTotal, orders, rm, type Order } from "@/lib/admin-mock";

export function generateStaticParams() {
  return orders.map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: PageProps<"/admin/pesanan/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `${id} · Pesanan · Ecard Kotakia` };
}

export default async function OrderDetailPage({ params }: PageProps<"/admin/pesanan/[id]">) {
  const { id } = await params;
  const order = orders.find((o) => o.id === id);
  if (!order) notFound();

  const total = orderTotal(order);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link
        href="/admin/pesanan"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="size-4" />
        Kembali ke senarai pesanan
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-4xl font-semibold">{order.id}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted">Dibuat pada {order.createdAt}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline">
            <Printer className="size-4" />
            Cetak Invois
          </Button>
          {order.status === "paid" && (
            <Button variant="outline">
              <RotateCcw className="size-4" />
              Pulangkan Wang
            </Button>
          )}
          {order.status === "pending" && (
            <Button>
              <CheckCircle2 className="size-4 text-gold-400" />
              Tandakan Dibayar
            </Button>
          )}
          {order.status !== "pending" && (
            <Button>
              <Send className="size-4 text-gold-400" />
              Hantar Resit
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Ringkasan item */}
          <Card>
            <CardHeader title="Ringkasan Pesanan" />
            <ul className="divide-y divide-line text-sm">
              <li className="flex justify-between gap-4 pb-3">
                <div>
                  <p className="font-medium">Pakej {order.pkg}</p>
                  <p className="text-xs text-muted">Template: {order.template}</p>
                </div>
                <span className="tabular-nums">{rm(order.pkgPrice)}</span>
              </li>
              {order.addons.map((a) => (
                <li key={a.name} className="flex justify-between gap-4 py-3">
                  <p>
                    <span className="mr-2 rounded bg-gold-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gold-800">
                      Tambahan
                    </span>
                    {a.name}
                  </p>
                  <span className="tabular-nums">{rm(a.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-line pt-4 text-sm">
              <Row label="Subjumlah" value={rm(order.pkgPrice + order.addons.reduce((s, a) => s + a.price, 0))} />
              {order.promo && (
                <Row
                  label={`Diskaun (${order.promo.code})`}
                  value={`- ${rm(order.promo.amount)}`}
                  valueClass="text-emerald-700"
                />
              )}
              <div className="flex items-center justify-between border-t border-line pt-3">
                <dt className="font-semibold">Jumlah</dt>
                <dd className="font-serif text-3xl font-semibold">{rm(total)}</dd>
              </div>
            </dl>
          </Card>

          {/* Bayaran */}
          <Card>
            <CardHeader title="Maklumat Bayaran" />
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <Info label="Kaedah" value={order.method} />
              <Info label="Gerbang pembayaran" value={order.provider} />
              <Info label="No. rujukan" value={order.ref} mono />
              <Info label="Tarikh bayaran" value={order.paidAt ?? "—"} />
            </dl>
          </Card>

          {/* Kad jemputan */}
          <Card>
            <CardHeader
              title="Kad Jemputan"
              action={
                <Link
                  href={`/k/${order.cardSlug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:underline"
                >
                  Buka kad
                  <ExternalLink className="size-3" />
                </Link>
              }
            />
            <div className="flex gap-4">
              <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-gold-100 to-gold-300 shadow-sm ring-1 ring-black/5">
                <span className="px-1 text-center font-serif text-xs font-semibold leading-tight text-gold-800">
                  {order.template}
                </span>
              </div>
              <dl className="grid flex-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                <Info label="Jenis majlis" value={order.eventType} />
                <Info label="Tarikh majlis" value={order.eventDate} />
                <Info label="Pautan" value={`kotakia.my/k/${order.cardSlug}`} mono />
                <Info label="Status kad" value={order.status === "paid" ? "Aktif" : "Belum aktif"} />
              </dl>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Pelanggan */}
          <Card>
            <CardHeader title="Pelanggan" />
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-gold-100 font-serif text-xl font-semibold text-gold-800">
                {order.customer.charAt(0)}
              </span>
              <div>
                <p className="font-medium">{order.customer}</p>
                <p className="text-xs text-muted">Pelanggan sejak Dis 2026</p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-muted">
                <Mail className="size-4" />
                <span className="truncate text-ink">{order.email}</span>
              </li>
              <li className="flex items-center gap-2.5 text-muted">
                <Phone className="size-4" />
                <span className="text-ink">{order.phone}</span>
              </li>
            </ul>
            <Button variant="outline" className="mt-5 w-full">
              <MessageCircle className="size-4" />
              WhatsApp Pelanggan
            </Button>
          </Card>

          {/* Garis masa */}
          <Card>
            <CardHeader title="Garis Masa" />
            <Timeline order={order} />
          </Card>

          {/* Nota */}
          <Card>
            <CardHeader title="Nota Dalaman" subtitle="Hanya dilihat oleh pentadbir" />
            <textarea
              rows={3}
              placeholder="Tambah nota untuk pesanan ini..."
              className="w-full resize-none rounded-xl border border-line bg-cream p-3 text-sm outline-none focus:border-gold-400"
            />
            <Button className="mt-3 w-full">Simpan Nota</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, valueClass = "" }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${valueClass}`}>{value}</dd>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-0.5 font-medium ${mono ? "font-mono text-[13px]" : ""}`}>{value}</dd>
    </div>
  );
}

function Timeline({ order }: { order: Order }) {
  const steps: { icon: typeof Clock; title: string; time: string; tone: string }[] = [
    { icon: CreditCard, title: "Pesanan dibuat", time: order.createdAt, tone: "bg-stone-100 text-stone-600" },
  ];
  if (order.status === "pending")
    steps.push({ icon: Clock, title: "Menunggu bayaran", time: "Belum diterima", tone: "bg-amber-50 text-amber-700" });
  if (order.status === "failed")
    steps.push({ icon: XCircle, title: "Bayaran gagal", time: order.createdAt, tone: "bg-red-50 text-red-700" });
  if (order.paidAt) {
    steps.push({ icon: CheckCircle2, title: "Bayaran diterima", time: order.paidAt, tone: "bg-emerald-50 text-emerald-700" });
    steps.push({ icon: CalendarDays, title: "Kad diaktifkan", time: order.paidAt, tone: "bg-gold-50 text-gold-800" });
  }
  if (order.status === "refunded")
    steps.push({ icon: RotateCcw, title: "Wang dipulangkan", time: "22 Dis 2026, 9:00 PG", tone: "bg-stone-100 text-stone-600" });

  return (
    <ol className="relative space-y-5">
      <span className="absolute bottom-3 left-4 top-3 w-px bg-line" />
      {steps.map((s) => {
        const Icon = s.icon;
        return (
          <li key={s.title} className="relative flex gap-3">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${s.tone}`}>
              <Icon className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium">{s.title}</p>
              <p className="text-xs text-muted">{s.time}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
