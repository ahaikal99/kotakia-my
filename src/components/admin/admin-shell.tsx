"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, CircleHelp, LogOut, Menu, Search, X } from "lucide-react";
import { logout } from "@/lib/auth-actions";
import { Sidebar } from "./sidebar";
import { SessionIdle } from "@/components/session-idle";

export type ShellUser = { name: string; username: string | null };

export function AdminShell({ children, user, badges }: { children: React.ReactNode; user: ShellUser | null; badges?: Record<string, number> }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-cream">
      {user && <SessionIdle loginPath="/admin/login" />}
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block print:hidden">
        <Sidebar badges={badges} />
      </aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">
            <Sidebar badges={badges} onNavigate={() => setOpen(false)} />
          </aside>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute left-[17rem] top-4 rounded-full bg-white p-2"
            aria-label="Tutup menu"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-30 flex h-16 print:hidden items-center gap-4 border-b border-line bg-white/85 px-4 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 hover:bg-cream lg:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-5" />
          </button>

          <div className="hidden max-w-md flex-1 items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm text-muted md:flex">
            <Search className="size-4" />
            <input
              placeholder="Cari pesanan, pelanggan, template..."
              className="w-full bg-transparent outline-none placeholder:text-muted/70"
            />
            <kbd className="rounded border border-line bg-white px-1.5 text-[10px]">⌘K</kbd>
          </div>

          <div className="ml-auto flex items-center gap-1">
            <IconButton label="Bantuan">
              <CircleHelp className="size-5" />
            </IconButton>
            <IconButton label="Notifikasi">
              <Bell className="size-5" />
              <span className="absolute right-2 top-2 size-2 rounded-full bg-gold-500 ring-2 ring-white" />
            </IconButton>

            <div className="mx-2 h-8 w-px bg-line" />

            <UserMenu user={user} />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

function IconButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="relative rounded-lg p-2.5 text-muted transition hover:bg-cream hover:text-ink"
    >
      {children}
    </button>
  );
}

function UserMenu({ user }: { user: ShellUser | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!user) return <span className="size-9 animate-pulse rounded-full bg-cream" />;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-3 rounded-xl py-1 pl-1 pr-2 hover:bg-cream"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-gold-100 font-serif text-lg font-semibold text-gold-800">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold">{user.name}</span>
          <span className="block text-xs text-muted">Pentadbir{user.username ? ` · @${user.username}` : ""}</span>
        </span>
        <ChevronDown className="size-4 text-muted" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
          <form action={logout}>
            <button type="submit" role="menuitem" className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
              <LogOut className="size-4" /> Log Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
