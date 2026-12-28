import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { NavLinks } from "./nav-links";
import { SessionIdle } from "@/components/session-idle";
import { customerLogout } from "@/lib/customer-auth-actions";

type ShellUser = { name: string; email: string } | null;

const initialsOf = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

// Shell tanpa usePathname: menu (yang tahu halaman aktif) dirender dalam Suspense sendiri.
// Desktop (lg+): menu sisi terapung. Telefon & tablet: bar atas ringkas + menu bawah terapung.
export function CustomerShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const initials = initialsOf(user?.name);

  return (
    <div className="min-h-screen bg-cream">
      {user && <SessionIdle loginPath="/log-masuk" />}
      {/* Cahaya emas lembut di latar */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_70%_0%,rgb(232_212_166/0.35),transparent)] print:hidden" />

      {/* ---------- Menu sisi (desktop) ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 p-4 lg:block print:hidden">
        <div className="flex h-full flex-col rounded-3xl bg-white/90 p-4 shadow-[0_1px_2px_rgb(28_25_20/0.04),0_16px_40px_-16px_rgb(107_76_28/0.18)] ring-1 ring-line backdrop-blur">
          <Link href="/akaun" className="flex items-center gap-2.5 px-2 pt-1 pb-6">
            <Image src="/kotakia-logo.png" alt="" width={34} height={34} priority />
            <span className="leading-none">
              <span className="block font-serif text-2xl font-semibold">Kotakia</span>
              <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.25em] text-gold-600 uppercase">Akaun pelanggan</span>
            </span>
          </Link>

          <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.2em] text-muted/70 uppercase">Menu</p>
          <Suspense fallback={<NavLinks variant="side" />}>
            <NavLinks variant="side" active />
          </Suspense>

          <div className="mt-auto space-y-3">
            <div className="pattern-diamond relative overflow-clip rounded-2xl bg-ink p-4 text-white">
              <Image src="/kotakia-logo.png" alt="" width={120} height={120} className="pointer-events-none absolute -right-8 -bottom-8 opacity-15" />
              <Sparkles className="size-5 text-gold-300" />
              <p className="mt-2 font-serif text-xl leading-tight font-semibold">Ada majlis baharu?</p>
              <p className="mt-1 text-xs text-white/60">Pilih template dan kad anda aktif dalam beberapa minit.</p>
              <Link
                href="/akaun/tempah"
                className="relative mt-3 inline-flex rounded-xl bg-gradient-to-br from-gold-300 to-gold-400 px-3.5 py-2 text-xs font-semibold text-ink transition hover:from-gold-200 hover:to-gold-300"
              >
                Tempah kad
              </Link>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-cream p-2.5">
              <Avatar initials={initials} />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold">{user?.name ?? "\u00a0"}</p>
                <p className="truncate text-xs text-muted">{user?.email ?? "\u00a0"}</p>
              </div>
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>

      {/* ---------- Bar atas (telefon & tablet) ---------- */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-cream/80 backdrop-blur-md lg:hidden print:hidden">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/akaun" className="flex items-center gap-2.5">
            <Image src="/kotakia-logo.png" alt="" width={30} height={30} priority />
            <span className="font-serif text-2xl font-semibold">Kotakia</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <Link href="/akaun/profil" aria-label="Profil">
              <Avatar initials={initials} />
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="relative pb-32 lg:pb-0 lg:pl-72 print:p-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10 print:p-0">{children}</div>
      </main>

      {/* ---------- Menu bawah (telefon & tablet) ---------- */}
      <Suspense fallback={<NavLinks variant="bottom" />}>
        <NavLinks variant="bottom" active />
      </Suspense>
    </div>
  );
}

function Avatar({ initials }: { initials: string }) {
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-ink to-ink-soft text-xs font-bold text-gold-300 ring-2 ring-white">
      {initials || "•"}
    </span>
  );
}

function LogoutButton() {
  return (
    <form action={customerLogout}>
      <button type="submit" title="Log keluar" aria-label="Log keluar" className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-red-50 hover:text-red-600">
        <LogOut className="size-4" />
      </button>
    </form>
  );
}
