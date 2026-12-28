"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { IDLE_MINUTES } from "@/lib/session-config";

const IDLE_MS = IDLE_MINUTES * 60_000;
const PING_EVERY = 60_000; // lapor aktiviti ke server paling kerap sekali seminit
const CHECK_EVERY = 15_000;
// Dikongsi antara tab: aktiviti di satu tab memanjangkan sesi di tab lain
const KEY_ACTIVE = "kotakia:lastActivity";
const KEY_PING = "kotakia:lastPing";
const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

const read = (k: string) => Number(localStorage.getItem(k)) || 0;
const write = (k: string, v: number) => {
  try {
    localStorage.setItem(k, String(v));
  } catch {}
};

// Log keluar automatik selepas IDLE_MINUTES tanpa aktiviti.
// Server tetap menjadi penentu: sesi tamat di DB walaupun komponen ini tidak berjalan.
export function SessionIdle({ loginPath }: { loginPath: string }) {
  const router = useRouter();
  useEffect(() => {
    let done = false;
    const now = () => Date.now();

    const expire = async () => {
      if (done) return;
      done = true;
      await fetch("/api/sesi", { method: "DELETE" }).catch(() => {});
      const next = location.pathname + location.search;
      router.replace(`${loginPath}?tamat=1&next=${encodeURIComponent(next)}`);
    };

    const ping = async () => {
      write(KEY_PING, now());
      const res = await fetch("/api/sesi", { method: "POST" }).catch(() => null);
      if (res?.status === 401) expire(); // sesi sudah ditamatkan di server
    };

    const onActivity = () => {
      if (done) return;
      const t = now();
      // Aktiviti selepas had tamat tidak menghidupkan semula sesi
      if (t - read(KEY_ACTIVE) > IDLE_MS && read(KEY_ACTIVE)) return void check();
      write(KEY_ACTIVE, t);
      if (t - read(KEY_PING) > PING_EVERY) ping();
    };

    const check = () => {
      if (!done && now() - read(KEY_ACTIVE) > IDLE_MS) expire();
    };

    // Memuatkan halaman dikira aktiviti (server juga sudah mengemas kini last_seen_at)
    write(KEY_ACTIVE, now());
    write(KEY_PING, now());

    EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true, capture: true }));
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(check, CHECK_EVERY);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onActivity, { capture: true }));
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [loginPath, router]);

  return null;
}
