import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircleHeart, Users, XCircle } from "lucide-react";
import { Card, CardHeader, Pill, SummaryTile } from "@/components/admin/card";
import { PreviewFonts } from "@/components/landing/template-preview";
import { CardTile, EmptyCards } from "@/components/customer/card-bits";
import { CreditCard } from "lucide-react";
import { listMyCards, listMyOrders, previewValues, recentActivity, requireCustomer } from "@/lib/customer";
import { fmtRM2 } from "@/lib/packages";
import { fontsFor } from "@/lib/design-fonts";
import { fmtDateTime } from "@/lib/format";

export default async function AccountHome({ searchParams }: PageProps<"/akaun">) {
  const [me, cards, activity, orders, sp] = await Promise.all([requireCustomer(), listMyCards(), recentActivity(), listMyOrders(), searchParams]);
  const fonts = await fontsFor(cards.flatMap((c) => (c.preview ? [c.preview.canvas] : [])));
  const unpaid = orders.filter((o) => o.status === "pending" || o.status === "failed");
  const first = me.name.split(/\s+/)[0];
  const live = cards.filter((c) => c.state === "live").length;
  const pax = cards.reduce((n, c) => n + c.pax, 0);
  const pending = cards.reduce((n, c) => n + c.pendingWishes, 0);

  return (
    <div className="space-y-8">
      <PreviewFonts fonts={fonts} />
      {sp.baru === "1" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-800 ring-1 ring-emerald-100">
          <CheckCircle2 className="size-5 shrink-0" /> Akaun anda berjaya didaftarkan. Selamat datang ke Kotakia!
        </p>
      )}

      <div>
        <p className="text-xs font-semibold tracking-[0.25em] text-gold-600 uppercase">Akaun saya</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold sm:text-5xl">Assalamualaikum, {first}</h1>
        <p className="mt-1 text-sm text-muted">Ini ringkasan kad jemputan dan tetamu anda.</p>
      </div>

      {unpaid.map((o) => (
        <Link
          key={o.id}
          href={`/akaun/pesanan/${o.id}/bayar`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100"
        >
          <span className="flex items-center gap-2">
            <CreditCard className="size-5 shrink-0" />
            <span>
              Pesanan <b className="font-mono">{o.orderNo}</b> ({o.cardTitle}) {o.status === "failed" ? "gagal dibayar" : "belum dibayar"}
            </span>
          </span>
          <span className="font-semibold">Bayar {fmtRM2(o.amountCents)} →</span>
        </Link>
      ))}

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <SummaryTile label="Kad aktif" value={String(live)} note={`${cards.length} kad keseluruhan`} />
        <SummaryTile label="Tetamu hadir" value={pax.toLocaleString("ms-MY")} note="Jumlah orang dari RSVP" />
        <SummaryTile label="Ucapan menunggu" value={String(pending)} note={pending ? "Perlu disemak sebelum dipaparkan" : "Semua sudah disemak"} />
      </div>

      {cards.length === 0 ? (
        <EmptyCards />
      ) : (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-lg font-semibold">Kad saya</h2>
            {cards.length > 2 && (
              <Link href="/akaun/kad" className="flex items-center gap-1 text-sm font-semibold text-gold-700 hover:underline">
                Lihat semua <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {cards.slice(0, 2).map((c) => (
              <CardTile key={c.id} card={c} fonts={fonts} values={previewValues(c.data)} />
            ))}
          </div>
        </section>
      )}

      {cards.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="RSVP terkini" subtitle="Tetamu yang baru menjawab" />
            {activity.rsvps.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Belum ada RSVP. Kongsi pautan kad anda untuk mula menerima jawapan.</p>
            ) : (
              <ul className="divide-y divide-line">
                {activity.rsvps.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {r.attending ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" /> : <XCircle className="size-5 shrink-0 text-stone-400" />}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{r.name}</p>
                        <p className="text-xs text-muted">{fmtDateTime(r.at)}</p>
                      </div>
                    </div>
                    {r.attending ? (
                      <span className="flex items-center gap-1 text-sm font-semibold">
                        <Users className="size-4 text-muted" /> {r.pax}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">Tidak hadir</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Ucapan terkini" subtitle="Doa dan ucapan daripada tetamu" />
            {activity.wishes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Belum ada ucapan.</p>
            ) : (
              <ul className="space-y-3">
                {activity.wishes.map((w) => (
                  <li key={w.id} className="rounded-xl bg-cream p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <MessageCircleHeart className="size-4 text-gold-600" /> {w.name}
                      </p>
                      {w.status === "pending" && <Pill tone="amber">Menunggu</Pill>}
                      {w.status === "hidden" && <Pill tone="stone">Disembunyikan</Pill>}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{w.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
