import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { NavLinks } from "./nav-links";
import { customerLogout } from "@/lib/customer-auth-actions";

// Shell tanpa usePathname: menu (yang tahu halaman aktif) dirender dalam Suspense sendiri
export function CustomerShell({ user, children }: { user: { name: string; email: string } | null; children: React.ReactNode }) {
  const initials = (user?.name ?? "")
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-cream pb-24 md:pb-0">
      <header className="sticky top-0 z-30 border-b print:hidden border-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/akaun" className="flex items-center gap-2.5">
            <Image src="/kotakia-logo.png" alt="" width={32} height={32} priority />
            <span className="font-serif text-2xl font-semibold">Kotakia</span>
          </Link>
          <Suspense fallback={<NavLinks variant="top" />}>
            <NavLinks variant="top" active />
          </Suspense>
          <div className="flex items-center gap-2">
            <div className="hidden text-right leading-tight sm:block">
              <p className="max-w-40 truncate text-sm font-semibold">{user?.name ?? "\u00a0"}</p>
              <p className="max-w-40 truncate text-xs text-muted">{user?.email ?? "\u00a0"}</p>
            </div>
            <span aria-hidden className="grid size-9 place-items-center rounded-full bg-ink text-xs font-bold text-gold-300">
              {initials || "•"}
            </span>
            <form action={customerLogout}>
              <button type="submit" title="Log keluar" aria-label="Log keluar" className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-red-50 hover:text-red-600">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>

      {/* Menu bawah untuk telefon */}
      <Suspense fallback={<NavLinks variant="bottom" />}>
        <NavLinks variant="bottom" active />
      </Suspense>
    </div>
  );
}
