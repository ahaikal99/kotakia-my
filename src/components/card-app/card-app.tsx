"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, LoaderCircle, MailOpen, MapPin, MessageCircleHeart, Phone, Send, Users } from "lucide-react";
import { googleFontsUrl, uploadedFontFaces } from "@/lib/font-css";
import type { CardAppData } from "@/lib/public-card";
import { MusicButton, useBackgroundMusic } from "./music";
import { BottomSheet } from "./sheet";
import { CalendarSheet, ContactSheet, Countdown, LocationSheet, RsvpSheet, WishesSheet } from "./sheets";
import { deriveTheme, fontFamilies } from "./theme";
import { fmtDate } from "./utils";

type SheetKey = "kalendar" | "lokasi" | "rsvp" | "ucapan" | "hubungi";

export function CardApp({ data, guest }: { data: CardAppData; guest?: string }) {
  const canvas = data.design.canvas as Record<string, unknown>;
  const theme = useMemo(() => deriveTheme(canvas), [canvas]);
  const [img, setImg] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const music = useBackgroundMusic(data.song?.url);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const close = useCallback(() => setSheet(null), []);
  const d = data.details;

  // Muat hanya font yang digunakan dalam design, kemudian render design kepada gambar
  const used = useMemo(() => {
    const fam = new Set(fontFamilies(canvas));
    return data.fonts.filter((f) => fam.has(f.family));
  }, [canvas, data.fonts]);
  const fontCss = googleFontsUrl(used);
  const faces = uploadedFontFaces(used);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    (async () => {
      const variants = ["400", "700", "italic 400", "600"];
      await Promise.allSettled(used.flatMap((f) => variants.map((v) => document.fonts.load(`${v} 40px "${f.family}"`))));
      const { renderCardImage } = await import("./render");
      url = await renderCardImage(canvas, data.design.width, data.design.height, data.values, data.mode === "preview");
      if (!cancelled) setImg(url);
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [canvas, data.design.width, data.design.height, data.values, data.mode, used]);

  const nav: { key: SheetKey; label: string; icon: typeof Phone; title: string }[] = [];
  if (d.startsAt) nav.push({ key: "kalendar", label: "Kalendar", icon: CalendarDays, title: "Simpan Tarikh" });
  if (d.venue?.name || d.venue?.address) nav.push({ key: "lokasi", label: "Lokasi", icon: MapPin, title: "Lokasi Majlis" });
  if (d.rsvp.enabled) nav.push({ key: "rsvp", label: "RSVP", icon: Send, title: "Sahkan Kehadiran" });
  if (d.wishesEnabled) nav.push({ key: "ucapan", label: "Ucapan", icon: MessageCircleHeart, title: "Ucapan Tetamu" });
  if (d.contacts.length) nav.push({ key: "hubungi", label: "Hubungi", icon: Phone, title: "Hubungi Tuan Rumah" });
  const current = nav.find((n) => n.key === sheet);

  const vars = {
    "--card-surface": theme.surface,
    "--card-ink": theme.dark ? "#f4eee3" : "#1c1914",
    "--card-accent": theme.accent,
    "--card-on-accent": theme.onAccent,
    "--card-bg": theme.bg,
  } as React.CSSProperties;

  return (
    <div className="card-root fixed inset-0 overflow-hidden bg-[#0e0c0a]" style={vars}>
      {fontCss && <link rel="stylesheet" href={fontCss} precedence="default" />}
      {faces && <style>{faces}</style>}

      {/* Latar kabur untuk skrin lebar (desktop / tablet) */}
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-3xl" />
      )}

      <div className="relative mx-auto flex h-full w-full max-w-[440px] flex-col overflow-hidden shadow-2xl sm:my-0" style={{ background: theme.bg }}>
        <main className="flex-1 overflow-y-auto overscroll-contain pb-32" style={{ color: "var(--card-ink)" }}>
          <div className="relative w-full" style={{ aspectRatio: `${data.design.width} / ${data.design.height}`, background: theme.bg }}>
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt={d.title || "Kad jemputan"} className="card-fade-in size-full object-contain" />
            ) : (
              <div className="flex size-full items-center justify-center">
                <LoaderCircle className="size-8 animate-spin opacity-40" />
              </div>
            )}
          </div>

          {/* Maklumat ringkas di bawah design */}
          <div className="space-y-4 px-5 pt-6">
            {d.startsAt && (
              <section className="card-sheet rounded-3xl p-5">
                <p className="mb-1 text-center text-[11px] font-semibold uppercase tracking-[0.25em] opacity-60">Menghitung hari</p>
                <p className="mb-4 text-center font-serif text-xl font-semibold">{fmtDate(d.startsAt)}</p>
                <Countdown start={d.startsAt} compact />
              </section>
            )}
            {d.rsvp.enabled && data.attendingCount > 0 && (
              <button type="button" onClick={() => setSheet("rsvp")} className="card-sheet flex w-full items-center gap-3 rounded-3xl p-5 text-left">
                <span className="card-accent rounded-2xl p-2.5">
                  <Users className="size-5" />
                </span>
                <span className="flex-1 text-sm">
                  <span className="block font-semibold">{data.attendingCount} tetamu akan hadir</span>
                  <span className="opacity-70">Sahkan kehadiran anda juga</span>
                </span>
              </button>
            )}
            {data.showBranding && (
              <p className="pb-2 pt-2 text-center text-[11px] opacity-50">
                Kad digital oleh <span className="font-semibold">{data.brandName}</span>
              </p>
            )}
          </div>
        </main>

        {data.song && opened && (
          <MusicButton
            playing={music.playing}
            onToggle={music.toggle}
            title={data.song.artist ? `${data.song.title} – ${data.song.artist}` : data.song.title}
          />
        )}

        {/* Menu bawah gaya app */}
        {nav.length > 0 && (
          <nav
            aria-label="Menu kad"
            className="card-nav absolute inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 flex items-end justify-around rounded-[26px] px-1 pb-2 pt-2 shadow-[0_8px_30px_rgba(0,0,0,0.18)] backdrop-blur-xl"
          >
            {nav.map((n) =>
              n.key === "rsvp" ? (
                <button key={n.key} type="button" onClick={() => setSheet(n.key)} className="flex flex-1 flex-col items-center gap-1">
                  <span className="card-accent card-nav-ring -mt-8 flex size-14 items-center justify-center rounded-full shadow-lg transition active:scale-95">
                    <n.icon className="size-6" />
                  </span>
                  <span className="text-[11px] font-semibold">{n.label}</span>
                </button>
              ) : (
                <button
                  key={n.key}
                  type="button"
                  onClick={() => setSheet(n.key)}
                  aria-current={sheet === n.key ? "true" : undefined}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 transition active:scale-95 ${sheet === n.key ? "card-nav-active" : "opacity-75"}`}
                >
                  <n.icon className="size-[22px]" />
                  <span className="text-[11px] font-medium">{n.label}</span>
                </button>
              ),
            )}
          </nav>
        )}

        <BottomSheet open={!!current} title={current?.title ?? ""} onClose={close}>
          {sheet === "kalendar" && <CalendarSheet data={data} />}
          {sheet === "lokasi" && <LocationSheet data={data} />}
          {sheet === "rsvp" && <RsvpSheet data={data} />}
          {sheet === "ucapan" && <WishesSheet data={data} />}
          {sheet === "hubungi" && <ContactSheet data={data} />}
        </BottomSheet>

        {/* Skrin pembuka: "sampul" kad */}
        <div
          className={`card-cover isolate absolute inset-0 z-50 flex flex-col items-center justify-center px-8 text-center transition-all duration-700 ${
            opened ? "pointer-events-none -translate-y-full opacity-0" : ""
          }`}
          aria-hidden={opened}
        >
          {/* Design kad dikaburkan sebagai latar sampul */}
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" aria-hidden className="card-fade-in absolute inset-0 -z-10 size-full scale-110 object-cover opacity-35 blur-md" />
          )}
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] opacity-70">Jemputan</p>
          <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight">{d.title || "Kad Jemputan"}</h1>
          {d.startsAt && <p className="mt-3 text-sm opacity-80">{fmtDate(d.startsAt)}</p>}
          {guest && (
            <div className="mt-10">
              <p className="text-xs opacity-60">Kepada</p>
              <p className="mt-1 text-lg font-semibold">{guest}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setOpened(true);
              music.start();
            }}
            className="card-accent mt-10 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg transition active:scale-95"
          >
            <MailOpen className="size-4" /> Buka Kad
          </button>
          {data.mode === "preview" && <p className="absolute bottom-8 text-xs opacity-60">Pratonton admin · data contoh</p>}
        </div>
      </div>
    </div>
  );
}
