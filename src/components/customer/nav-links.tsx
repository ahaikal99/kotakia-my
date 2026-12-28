"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Mail, Plus, Receipt, UserRound } from "lucide-react";

const NAV = [
  { href: "/akaun", label: "Utama", icon: Home, exact: true },
  { href: "/akaun/kad", label: "Kad Saya", icon: Mail },
  { href: "/akaun/tempah", label: "Tempah", icon: Plus },
  { href: "/akaun/pesanan", label: "Pesanan", icon: Receipt },
  { href: "/akaun/profil", label: "Profil", icon: UserRound },
];

type Item = (typeof NAV)[number];
const isOn = (path: string, n: Item) => (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));

function ActivePath({ children }: { children: (path: string) => React.ReactNode }) {
  return <>{children(usePathname())}</>;
}

// variant "side": menu sisi (desktop); "bottom": menu bawah terapung (telefon & tablet).
// active=false dipakai sebagai fallback Suspense (tanpa usePathname).
export function NavLinks({ variant, active }: { variant: "side" | "bottom"; active?: boolean }) {
  const render = (path: string) => (variant === "side" ? <SideNav path={path} /> : <BottomNav path={path} />);
  return active ? <ActivePath>{render}</ActivePath> : render("");
}

function SideNav({ path }: { path: string }) {
  return (
    <nav aria-label="Akaun" className="space-y-1">
      {NAV.map((n) => {
        const on = isOn(path, n);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
              on ? "bg-ink text-white shadow-lg shadow-ink/15" : "text-muted hover:bg-cream hover:text-ink"
            }`}
          >
            <span
              className={`grid size-8 place-items-center rounded-xl transition ${
                on ? "bg-white/10 text-gold-300" : "bg-cream text-gold-700 group-hover:bg-white"
              }`}
            >
              <n.icon className="size-4" />
            </span>
            {n.label}
            {on && <span aria-hidden className="ml-auto size-1.5 rounded-full bg-gold-300" />}
          </Link>
        );
      })}
    </nav>
  );
}

function BottomNav({ path }: { path: string }) {
  return (
    <nav
      aria-label="Akaun (telefon)"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 rounded-3xl bg-ink/95 px-2 shadow-2xl shadow-ink/30 ring-1 ring-white/10 backdrop-blur-md lg:hidden print:hidden"
    >
      <div className="grid grid-cols-5">
        {NAV.map((n) => {
          const on = isOn(path, n);
          // "Tempah" dipaparkan sebagai butang emas di tengah
          if (n.href === "/akaun/tempah")
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} aria-label={n.label} className="flex justify-center">
                <span className="-mt-5 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-500 text-ink shadow-lg ring-4 shadow-gold-900/30 ring-cream">
                  <n.icon className="size-6" strokeWidth={2.5} />
                </span>
              </Link>
            );
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${on ? "text-gold-300" : "text-white/55"}`}
            >
              <n.icon className="size-5" />
              {n.label}
              <span aria-hidden className={`h-0.5 w-4 rounded-full ${on ? "bg-gold-300" : "bg-transparent"}`} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
