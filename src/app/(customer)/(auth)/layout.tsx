import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, MapPin, MessageCircleHeart } from "lucide-react";

// Susun atur halaman log masuk & daftar pelanggan
export default function CustomerAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-cream lg:grid-cols-[1fr_1.05fr]">
      <section className="flex flex-col px-6 py-8 sm:px-10">
        <Link href="/" className="flex w-fit items-center gap-2.5">
          <Image src="/kotakia-logo.png" alt="" width={36} height={36} priority />
          <span className="font-serif text-2xl font-semibold">Kotakia</span>
        </Link>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>
        <p className="text-center text-xs text-muted lg:text-left">
          <Link href="/" className="hover:text-gold-700">
            ← Kembali ke laman utama
          </Link>
        </p>
      </section>

      <section className="pattern-diamond relative hidden overflow-clip bg-ink p-12 lg:flex lg:flex-col lg:justify-end">
        <Image src="/kotakia-logo.png" alt="" width={560} height={560} className="pointer-events-none absolute -top-24 -right-32 opacity-[0.1]" />
        <div className="relative max-w-md">
          <p className="text-xs font-semibold tracking-[0.3em] text-gold-400 uppercase">Akaun pelanggan</p>
          <h2 className="mt-4 font-serif text-5xl leading-tight font-semibold text-white">Urus jemputan anda dari satu tempat.</h2>
          <ul className="mt-8 space-y-4 text-sm text-white/75">
            {[
              { icon: CalendarCheck, t: "Pantau RSVP tetamu dan jumlah kehadiran secara langsung" },
              { icon: MessageCircleHeart, t: "Baca, papar atau sembunyikan ucapan tetamu" },
              { icon: MapPin, t: "Kemas kini tarikh, lokasi dan kenalan pada bila-bila masa" },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-gold-300">
                  <I className="size-4" />
                </span>
                <span className="pt-1.5">{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
