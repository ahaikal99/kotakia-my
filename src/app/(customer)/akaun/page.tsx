import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, MessageCircleHeart, Plus, Users, XCircle } from "lucide-react";
import { Card, CardHeader, Pill } from "@/components/admin/card";
import { StatTile } from "@/components/customer/ui";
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

      <section className="pattern-diamond relative overflow-clip rounded-[2rem] bg-ink p-6 text-white shadow-xl shadow-ink/10 sm:p-8 lg:p-10">
        <Image src="/kotakia-logo.png" alt="" width={320} height={320} className="pointer-events-none absolute -top-20 -right-20 opacity-10" />
        <div aria-hidden className="absolute -bottom-32 -left-16 size-80 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.25em] text-gold-300 uppercase">
              <span aria-hidden className="h-px w-6 bg-gold-300/70" />
              Akaun saya
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-tight font-semibold sm:text-5xl">Assalamualaikum, {first}</h1>
            <p className="mt-2 text-sm text-white/65">Ini ringkasan kad jemputan dan tetamu anda.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/akaun/tempah"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-gold-300 to-gold-400 px-4 py-2.5 text-sm font-semibold text-ink transition hover:from-gold-200 hover:to-gold-300"
            >
              <Plus className="size-4" strokeWidth={2.5} /> Tempah kad baharu
            </Link>
            {cards.length > 0 && (
              <Link href="/akaun/kad" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15">
                <Mail className="size-4" /> Kad saya
              </Link>
            )}
          </div>
        </div>
      </section>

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
        <StatTile icon={Mail} label="Kad aktif" value={String(live)} note={`${cards.length} kad keseluruhan`} />
        <StatTile icon={Users} tone="emerald" label="Tetamu hadir" value={pax.toLocaleString("ms-MY")} note="Jumlah orang dari RSVP" />
        <StatTile icon={MessageCircleHeart} tone="rose" label="Ucapan menunggu" value={String(pending)} note={pending ? "Perlu disemak sebelum dipaparkan" : "Semua sudah disemak"} />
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
