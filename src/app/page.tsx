import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  Crown,
  Layers,
  Link2,
  MapPin,
  Menu,
  MessageCircleHeart,
  Music,
  Play,
  Send,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { getLandingData, type LandingData } from "@/lib/landing";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";

const rm = (n: number) => `RM ${n.toLocaleString("en-MY", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const metadata: Metadata = {
  title: "Ecard Kotakia — Kad Jemputan Digital untuk Semua Majlis",
  description:
    "Kad jemputan digital gaya app telefon: RSVP, lokasi Waze & Google Maps, lagu latar, animasi buka kad dan ucapan tetamu. Untuk perkahwinan, aqiqah, hari jadi dan majlis korporat.",
  openGraph: {
    title: "Ecard Kotakia — Kad Jemputan Digital",
    description: "Jemputan yang indah, terus ke telefon tetamu. RSVP, lokasi, lagu & ucapan dalam satu pautan.",
    type: "website",
    locale: "ms_MY",
  },
};

const NAV = [
  { href: "#ciri", label: "Ciri" },
  { href: "#template", label: "Template" },
  { href: "#harga", label: "Harga" },
  { href: "#soalan", label: "Soalan" },
];

const FEATURES = [
  { icon: Smartphone, title: "Gaya app telefon", text: "Kad dibuka seperti app, lengkap dengan menu bawah. Tiada muat turun diperlukan." },
  { icon: CalendarCheck, title: "RSVP dalam talian", text: "Tetamu sahkan kehadiran dan bilangan orang. Senarai dikemas kini serta-merta." },
  { icon: MapPin, title: "Lokasi Waze & Maps", text: "Satu tekan terus ke Waze atau Google Maps. Tiada lagi tetamu sesat jalan." },
  { icon: MessageCircleHeart, title: "Ucapan tetamu", text: "Kumpul doa dan ucapan daripada tetamu, dengan kawalan paparan oleh anda." },
  { icon: Music, title: "Lagu latar", text: "Pilih lagu yang bermain bila kad dibuka, atau bila tetamu sampai ke halaman tertentu." },
  { icon: Sparkles, title: "Animasi buka kad", text: "Pintu, tirai atau sampul surat terbuka, dan tulisan muncul satu demi satu." },
  { icon: Layers, title: "Berbilang halaman", text: "Tentatif, doa, ucapan dan penutup, semuanya dalam satu kad yang mudah ditatal." },
  { icon: Link2, title: "Nama tetamu pada kad", text: "Kongsi pautan khas dan nama setiap tetamu dipaparkan pada sampul kad." },
];

const STEPS = [
  { title: "Pilih template", text: "Pilih design mengikut jenis majlis anda, daripada perkahwinan hingga majlis korporat." },
  { title: "Isi maklumat majlis", text: "Nama, tarikh, masa, lokasi dan lagu. Kad anda siap dalam beberapa minit." },
  { title: "Kongsi pautan", text: "Hantar melalui WhatsApp, Telegram atau media sosial. RSVP terus masuk." },
];

const FAQ = [
  { q: "Adakah tetamu perlu muat turun app?", a: "Tidak. Kad dibuka terus dalam pelayar telefon melalui pautan, sama ada di iPhone atau Android." },
  { q: "Berapa lama kad saya aktif?", a: "Bergantung pada pakej yang dipilih, dari 3 hingga 12 bulan. Selepas majlis, kad memaparkan mesej terima kasih kepada tetamu." },
  { q: "Bolehkah saya ubah maklumat selepas kad dikongsi?", a: "Boleh. Pautan kekal sama dan tetamu sentiasa melihat maklumat terkini, jadi tidak perlu hantar semula." },
  { q: "Bagaimana saya lihat senarai RSVP?", a: "Semua jawapan RSVP dan ucapan tetamu dikumpul di satu tempat, lengkap dengan jumlah tetamu yang hadir." },
  { q: "Adakah kad sesuai untuk majlis selain perkahwinan?", a: "Ya. Kami ada template untuk aqiqah, hari jadi, doa selamat, reunion dan majlis korporat." },
];

function contactHref(c: LandingData["contact"], msg: string) {
  if (c.whatsapp) return `${c.whatsapp}?text=${encodeURIComponent(msg)}`;
  if (c.email) return `mailto:${c.email}?subject=${encodeURIComponent(msg)}`;
  return "#hubungi";
}

export default async function Home() {
  const data = await getLandingData();
  const order = (what = "kad jemputan digital") => contactHref(data.contact, `Salam, saya berminat dengan ${what} ${data.brand}.`);
  const heroTpl = data.templates.find((t) => t.id === data.demo?.templateId) ?? data.templates[0] ?? null;
  const demoHref = data.demo ? `/k/${data.demo.slug}?untuk=${encodeURIComponent("Tetamu Kotakia")}` : null;

  return (
    <div className="bg-cream text-ink">
      <PreviewFonts fonts={data.fonts} />
      <Header brand={data.brand} orderHref={order()} />

      <main>
        {/* ---------- Hero ---------- */}
        <section className="relative overflow-clip">
          <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] size-[42rem] rounded-full bg-gold-200/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute bottom-[-12rem] left-[-12%] size-[30rem] rounded-full bg-gold-100/70 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20 lg:pb-28">
            <div className="lp-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-gold-200 bg-white/70 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-gold-700">
                <Sparkles className="size-3.5" /> Kad jemputan digital untuk semua majlis
              </p>
              <h1 className="mt-6 font-serif text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
                Jemputan yang indah, <span className="text-gold-600 italic">terus ke telefon</span> tetamu.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted text-pretty">
                Satu pautan untuk segalanya: RSVP, lokasi, lagu latar, tentatif dan ucapan tetamu. Dibuka seperti app, tanpa perlu dimuat turun.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                {demoHref && (
                  <Link
                    href={demoHref}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-ink/15 transition hover:bg-ink-soft"
                  >
                    <Play className="size-4 fill-current" /> Lihat demo kad
                  </Link>
                )}
                <a
                  href="#harga"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-300 bg-white px-6 py-3.5 text-sm font-semibold text-gold-800 transition hover:border-gold-400 hover:bg-gold-50"
                >
                  Lihat harga <ArrowRight className="size-4" />
                </a>
              </div>
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {["Tiada app diperlukan", "RSVP masuk serta-merta", "Siap dalam beberapa minit"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="size-4 text-gold-600" /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <HeroPhone>
              {heroTpl && (
                <TemplatePreview preview={heroTpl.preview} thumb={heroTpl.thumb} fonts={data.fonts} sample={data.sample} alt="" className="size-full" eager />
              )}
            </HeroPhone>
          </div>
        </section>

        {/* ---------- Kategori ---------- */}
        {data.categories.length > 0 && (
          <section aria-label="Jenis majlis" className="border-y border-line bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-3 px-5 py-7 sm:px-8">
              <span className="mr-2 text-xs font-semibold tracking-[0.2em] text-muted uppercase">Untuk majlis</span>
              {data.categories.map((c) => (
                <span key={c.slug} className="rounded-full bg-cream px-4 py-2 text-sm font-medium text-ink-soft ring-1 ring-line">
                  {c.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* ---------- Ciri ---------- */}
        <section id="ciri" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead eyebrow="Ciri-ciri" title="Semua yang tetamu perlukan, dalam satu pautan" />
            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-xl hover:shadow-gold-900/5">
                  <span className="grid size-11 place-items-center rounded-2xl bg-gold-50 text-gold-600 ring-1 ring-gold-100">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Cara ---------- */}
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead eyebrow="Cara ia berfungsi" title="Tiga langkah, kad anda siap dikongsi" dark />
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                  <span className="font-serif text-6xl leading-none font-semibold text-gold-400">{i + 1}</span>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Template ---------- */}
        <section id="template" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead eyebrow="Template" title="Design untuk setiap majlis" sub="Setiap template boleh disesuaikan dengan nama, tarikh, warna dan lagu pilihan anda." />
            {data.templates.length > 0 ? (
              <div className="mt-14 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {data.templates.map((t) => (
                  <Link key={t.id} href={`/akaun/tempah/${t.id}`} className="group block" aria-label={`Tempah template ${t.name}`}>
                  <figure>
                    <div className="relative aspect-[9/16] overflow-clip rounded-3xl bg-gold-50 shadow-lg ring-1 shadow-gold-900/10 ring-line">
                      {t.thumb || t.preview ? (
                        <TemplatePreview preview={t.preview} thumb={t.thumb} fonts={data.fonts} sample={data.sample} alt={`Template ${t.name}`} className="size-full" />
                      ) : (
                        <div className="grid size-full place-items-center font-serif text-2xl text-gold-700">{t.name}</div>
                      )}
                      {t.premium && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-gold-200 backdrop-blur">
                          <Crown className="size-3" /> Premium
                        </span>
                      )}
                    </div>
                    <figcaption className="mt-3 px-1">
                      <p className="font-semibold">{t.name}</p>
                      {t.category && <p className="text-sm text-muted">{t.category}</p>}
                    </figcaption>
                  </figure>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-10 text-center text-muted">Template baharu akan dipaparkan di sini tidak lama lagi.</p>
            )}
            {demoHref && (
              <div className="mt-12 text-center">
                <Link href={demoHref} className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 underline-offset-4 hover:underline">
                  Cuba buka kad demo <ArrowRight className="size-4" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ---------- Harga ---------- */}
        <section id="harga" className="scroll-mt-20 border-t border-line bg-white">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead eyebrow="Harga" title="Bayar sekali, untuk satu majlis" sub="Tiada langganan bulanan. Pilih pakej yang sesuai dengan saiz majlis anda." />
            <div className="mx-auto mt-14 grid max-w-5xl items-start gap-6 lg:grid-cols-3">
              {data.plans.map((p) => (
                <div
                  key={p.id}
                  className={`relative flex flex-col rounded-3xl p-8 ${
                    p.featured ? "bg-ink text-white shadow-2xl shadow-ink/25 lg:-mt-4 lg:pb-12" : "border border-line bg-cream"
                  }`}
                >
                  {p.featured && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gold-400 px-4 py-1.5 text-xs font-bold tracking-wide text-ink">
                      Paling popular
                    </span>
                  )}
                  <h3 className="font-serif text-3xl font-semibold">{p.name}</h3>
                  <p className={`mt-1 text-sm ${p.featured ? "text-white/65" : "text-muted"}`}>{p.tagline}</p>
                  <div className="mt-6 flex items-end gap-2">
                    <span className="text-5xl font-bold tracking-tight">{rm(p.price)}</span>
                    {p.comparePrice && (
                      <span className={`pb-1.5 text-sm line-through ${p.featured ? "text-white/45" : "text-muted"}`}>{rm(p.comparePrice)}</span>
                    )}
                  </div>
                  <p className={`mt-2 flex items-center gap-1.5 text-sm ${p.featured ? "text-gold-200" : "text-gold-700"}`}>
                    <Clock className="size-4" /> {p.duration}
                  </p>
                  <ul className="mt-7 flex-1 space-y-3 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-3">
                        <Check className={`mt-0.5 size-4 shrink-0 ${p.featured ? "text-gold-300" : "text-gold-600"}`} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/akaun/tempah"
                    className={`mt-9 rounded-full px-6 py-3.5 text-center text-sm font-semibold transition ${
                      p.featured ? "bg-gold-400 text-ink hover:bg-gold-300" : "bg-ink text-white hover:bg-ink-soft"
                    }`}
                  >
                    Pilih {p.name}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Soalan ---------- */}
        <section id="soalan" className="scroll-mt-20">
          <div className="mx-auto max-w-3xl px-5 py-24 sm:px-8">
            <SectionHead eyebrow="Soalan lazim" title="Ada soalan?" />
            <div className="mt-12 divide-y divide-line rounded-3xl border border-line bg-white">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {f.q}
                    <ChevronDown className="size-5 shrink-0 text-gold-600 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- CTA ---------- */}
        <section className="px-5 pb-24 sm:px-8">
          <div className="relative mx-auto max-w-6xl overflow-clip rounded-[2rem] bg-gradient-to-br from-gold-500 via-gold-600 to-gold-800 px-8 py-16 text-center text-white sm:px-16">
            <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-white/10 blur-2xl" />
            <h2 className="relative font-serif text-4xl font-semibold text-balance sm:text-5xl">Sedia untuk kongsi berita gembira?</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-white/85">Daftar percuma, pilih template, dan kad jemputan anda boleh aktif hari ini juga.</p>
            <div className="relative mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/akaun/tempah" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-gold-800 transition hover:bg-gold-50">
                <Send className="size-4" /> Tempah kad sekarang
              </Link>
              {demoHref && (
                <Link href={demoHref} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-7 py-3.5 text-sm font-semibold transition hover:bg-white/10">
                  <Play className="size-4" /> Lihat demo
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer data={data} />
    </div>
  );
}

function SectionHead({ eyebrow, title, sub, dark }: { eyebrow: string; title: string; sub?: string; dark?: boolean }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className={`text-xs font-bold tracking-[0.25em] uppercase ${dark ? "text-gold-300" : "text-gold-600"}`}>{eyebrow}</p>
      <h2 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{title}</h2>
      {sub && <p className={`mt-4 text-pretty ${dark ? "text-white/65" : "text-muted"}`}>{sub}</p>}
    </div>
  );
}

function Header({ brand, orderHref }: { brand: string; orderHref: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/kotakia-logo.png" alt="" width={36} height={36} priority />
          <span className="font-serif text-2xl font-semibold">{brand}</span>
        </Link>
        <nav aria-label="Utama" className="hidden items-center gap-8 text-sm font-medium text-ink-soft md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="transition hover:text-gold-700">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/log-masuk" className="hidden rounded-full px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:text-gold-700 sm:inline-block">
            Log masuk
          </Link>
          <Link href="/daftar" className="hidden rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-soft sm:inline-block">
            Daftar
          </Link>
          {/* Menu mudah alih tanpa JavaScript */}
          <details className="relative md:hidden [&_summary::-webkit-details-marker]:hidden">
            <summary aria-label="Menu" className="grid size-10 cursor-pointer list-none place-items-center rounded-full ring-1 ring-line">
              <Menu className="size-5" />
            </summary>
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-line bg-white p-2 shadow-xl">
              {NAV.map((n) => (
                <a key={n.href} href={n.href} className="block rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-cream">
                  {n.label}
                </a>
              ))}
              <Link href="/log-masuk" className="mt-1 block rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-cream">
                Log masuk
              </Link>
              <Link href="/daftar" className="mt-1 block rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-semibold text-white">
                Daftar
              </Link>
              <a href={orderHref} className="mt-1 block rounded-xl border border-line px-4 py-2.5 text-center text-sm font-semibold">
                Hubungi kami
              </a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

function HeroPhone({ children }: { children: React.ReactNode }) {
  return (
    <div className="lp-rise relative mx-auto w-full max-w-[19rem] [animation-delay:150ms] sm:max-w-[21rem]" aria-hidden>
      <div className="relative rotate-[2deg] rounded-[3rem] bg-ink p-3 shadow-2xl shadow-ink/30">
        <div className="relative aspect-[9/19] overflow-clip rounded-[2.4rem] bg-gold-50">
          {children ?? <div className="grid size-full place-items-center bg-gradient-to-b from-gold-50 to-gold-200 font-serif text-3xl text-gold-800">Arif &amp; Najihah</div>}
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-around rounded-2xl bg-white/95 px-2 pt-2 pb-2.5 text-[9px] font-medium text-ink-soft shadow-lg">
            {[CalendarCheck, MapPin].map((I, i) => (
              <I key={i} className="size-4" />
            ))}
            <span className="-mt-6 grid size-10 place-items-center rounded-full bg-gold-600 text-white shadow-md">
              <Send className="size-4" />
            </span>
            {[MessageCircleHeart, Music].map((I, i) => (
              <I key={i} className="size-4" />
            ))}
          </div>
        </div>
        <span className="absolute top-5 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
      </div>

      <div className="lp-float absolute top-[18%] -left-10 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl ring-1 ring-line sm:-left-16">
        <span className="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <Users className="size-4" />
        </span>
        <div className="text-xs">
          <p className="font-semibold">RSVP baharu</p>
          <p className="text-muted">Encik Ali · 4 orang</p>
        </div>
      </div>
      <div className="lp-float absolute -right-6 bottom-[24%] flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl ring-1 ring-line [animation-delay:1.2s] sm:-right-14">
        <span className="grid size-8 place-items-center rounded-full bg-gold-50 text-gold-600">
          <MessageCircleHeart className="size-4" />
        </span>
        <div className="text-xs">
          <p className="font-semibold">Ucapan baharu</p>
          <p className="text-muted">“Selamat pengantin baru!”</p>
        </div>
      </div>
    </div>
  );
}

function Footer({ data }: { data: LandingData }) {
  const c = data.contact;
  return (
    <footer id="hubungi" className="scroll-mt-20 border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/kotakia-logo.png" alt="" width={32} height={32} />
            <span className="font-serif text-2xl font-semibold">{data.brand}</span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">Kad jemputan digital untuk semua majlis: perkahwinan, aqiqah, hari jadi dan banyak lagi.</p>
          {c.company && (
            <p className="mt-4 text-xs text-muted">
              {c.company}
              {c.ssm && ` (${c.ssm})`}
            </p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold">Pautan</p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="hover:text-gold-700">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Hubungi kami</p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            {c.whatsapp && (
              <li>
                <a href={c.whatsapp} className="hover:text-gold-700">
                  WhatsApp
                </a>
              </li>
            )}
            {c.phone && <li>{c.phone}</li>}
            {c.email && (
              <li>
                <a href={`mailto:${c.email}`} className="hover:text-gold-700">
                  {c.email}
                </a>
              </li>
            )}
            {c.address && <li className="whitespace-pre-line">{c.address}</li>}
            {c.social.map((s) => (
              <li key={s.label}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-gold-700">
                  {s.label}
                </a>
              </li>
            ))}
            {!c.whatsapp && !c.phone && !c.email && c.social.length === 0 && <li>Maklumat hubungan akan dikemas kini.</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-muted sm:px-8">
          © {data.year} {data.brand}. Hak cipta terpelihara.
        </p>
      </div>
    </footer>
  );
}
