"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { adminMenu, type MenuItem } from "@/lib/admin-menu";
import { logout } from "@/lib/auth-actions";
import { Logo } from "./logo";

export function Sidebar({ onNavigate, badges }: { onNavigate?: () => void; badges?: Record<string, number> }) {
  return (
    <div className="flex h-full flex-col bg-ink text-white/70">
      <div className="px-6 py-6">
        <Logo size={36} tone="light" />
      </div>

      {/* usePathname perlu dalam Suspense untuk laluan dinamik; sandaran tanpa item aktif */}
      <Suspense fallback={<NavList pathname="" badges={badges} onNavigate={onNavigate} />}>
        <ActiveNav badges={badges} onNavigate={onNavigate} />
      </Suspense>

      <div className="border-t border-white/10 p-3">
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-[18px]" />
            Log Keluar
          </button>
        </form>
      </div>
    </div>
  );
}

function ActiveNav(props: { onNavigate?: () => void; badges?: Record<string, number> }) {
  return <NavList pathname={usePathname()} {...props} />;
}

function NavList({ pathname, onNavigate, badges }: { pathname: string; onNavigate?: () => void; badges?: Record<string, number> }) {
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
      {adminMenu.map((group) => (
        <div key={group.title}>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.label}>
                <NavItem
                  item={item.href && badges?.[item.href] ? { ...item, badge: String(badges[item.href]) } : item}
                  active={
                    !!item.href &&
                    (item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href))
                  }
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NavItem({
  item,
  active,
  onNavigate,
}: {
  item: MenuItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const className = `group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
    active ? "bg-gold-400/12 font-medium text-white" : "hover:bg-white/5 hover:text-white"
  }`;

  const content = (
    <>
      {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold-400" />}
      <Icon className={`size-[18px] ${active ? "text-gold-400" : ""}`} />
      <span className="flex-1 text-left">{item.label}</span>
      {item.badge && (
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            Number.isNaN(Number(item.badge))
              ? "bg-gold-400 text-ink"
              : "bg-white/10 text-white/80"
          }`}
        >
          {item.badge}
        </span>
      )}
    </>
  );

  // Menu yang belum ada fungsi: paparan sahaja
  if (!item.href) {
    return (
      <button type="button" className={className} title="Akan datang">
        {content}
      </button>
    );
  }

  return (
    <Link href={item.href} className={className} onClick={onNavigate}>
      {content}
    </Link>
  );
}
