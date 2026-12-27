"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Mail, PlusCircle, Receipt, UserRound } from "lucide-react";

const NAV = [
  { href: "/akaun", label: "Utama", icon: Home, exact: true },
  { href: "/akaun/kad", label: "Kad Saya", icon: Mail },
  { href: "/akaun/tempah", label: "Tempah", icon: PlusCircle },
  { href: "/akaun/pesanan", label: "Pesanan", icon: Receipt },
  { href: "/akaun/profil", label: "Profil", icon: UserRound },
];

function ActivePath({ children }: { children: (path: string) => React.ReactNode }) {
  return <>{children(usePathname())}</>;
}

// variant "top": menu atas (desktop); "bottom": menu bawah (telefon).
// active=false dipakai sebagai fallback Suspense (tanpa usePathname).
export function NavLinks({ variant, active }: { variant: "top" | "bottom"; active?: boolean }) {
  const render = (path: string) => {
    const on = (n: (typeof NAV)[number]) => (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));
    return variant === "top" ? (
      <nav aria-label="Akaun" className="hidden items-center gap-1 md:flex print:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on(n) ? "page" : undefined}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${on(n) ? "bg-gold-50 text-gold-800" : "text-muted hover:bg-cream hover:text-ink"}`}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    ) : (
      <nav aria-label="Akaun (telefon)" className="fixed inset-x-0 bottom-0 z-30 border-t print:hidden border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on(n) ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${on(n) ? "text-gold-700" : "text-muted"}`}
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    );
  };
  return active ? <ActivePath>{render}</ActivePath> : render("");
}
