"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, LoaderCircle, MapPin, MessageCircleHeart, Phone, Send, Users } from "lucide-react";
import { googleFontsUrl, uploadedFontFaces } from "@/lib/font-css";
import type { CardAppData } from "@/lib/public-card";
import { openingMs, parseOpening } from "@/lib/card-animation";
import { designCover, designPages, parseMusic } from "@/lib/card-design";
import { AnimatedDesign } from "./animated-design";
import { Cover } from "./cover";
import { MusicButton, useBackgroundMusic } from "./music";
import type { CardHotspot, CardLayer, CardSlot } from "./render";
import { Lightbox, SlotView, type GuestWish } from "./slots";
import type { ButtonAction } from "@/lib/card-button";
import { BottomSheet } from "./sheet";
import { CalendarSheet, ContactSheet, Countdown, LocationSheet, RsvpSheet, WishesSheet } from "./sheets";
import { deriveTheme, fontFamilies } from "./theme";
import { fmtDate } from "./utils";

type SheetKey = "kalendar" | "lokasi" | "rsvp" | "ucapan" | "hubungi";

// `embedded`: dipaparkan dalam bingkai (pratonton editor), bukan skrin penuh
export function CardApp({ data, guest, embedded }: { data: CardAppData; guest?: string; embedded?: boolean }) {
  const canvas = data.design.canvas as Record<string, unknown>;
  const theme = useMemo(() => deriveTheme(canvas), [canvas]);
  const pages = useMemo(() => designPages(data.design), [data.design]);
  const coverJson = useMemo(() => designCover(data.design), [data.design]);
  const musicCfg = useMemo(() => parseMusic(data.design.music), [data.design.music]);
  const [img, setImg] = useState<string | null>(null);
  const [pageLayers, setPageLayers] = useState<(CardLayer[] | null)[]>(() => pages.map(() => null));
  const [pageSpots, setPageSpots] = useState<CardHotspot[][]>(() => pages.map(() => []));
  const [pageSlots, setPageSlots] = useState<CardSlot[][]>(() => pages.map(() => []));
  const [wishList, setWishList] = useState<GuestWish[]>(() => data.wishes);
  const addWish = useCallback((w: GuestWish) => setWishList((l) => [w, ...l]), []);
  const [photo, setPhoto] = useState<number | null>(null);
  const [coverLayers, setCoverLayers] = useState<CardLayer[] | null>(null);
  const [opened, setOpened] = useState(false);
  const [revealed, setRevealed] = useState(false); // animasi buka kad hampir tamat
  const opening = parseOpening(data.design.opening);
  const music = useBackgroundMusic(data.song?.url, musicCfg.startAt);
  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const close = useCallback(() => setSheet(null), []);
  const scroller = useRef<HTMLElement>(null);
  const d = data.details;

  // {{nama_tetamu}} diisi dari pautan (?untuk=Nama)
  const values = useMemo(() => ({ ...data.values, nama_tetamu: guest?.trim() || "Tetamu yang dihormati" }), [data.values, guest]);

  // Muat hanya font yang digunakan dalam design (semua halaman + sampul)
  const used = useMemo(() => {
    const fam = new Set([...pages.map((p) => p.canvas), ...(coverJson ? [coverJson] : [])].flatMap((c) => fontFamilies(c)));
    return data.fonts.filter((f) => fam.has(f.family));
  }, [pages, coverJson, data.fonts]);
  const fontCss = googleFontsUrl(used);
  const faces = uploadedFontFaces(used);

  // Render sampul dahulu (dilihat pertama), kemudian setiap halaman satu demi satu
  useEffect(() => {
    const urls: string[] = [];
    let cancelled = false;
    (async () => {
      const variants = ["400", "700", "italic 400", "600"];
      await Promise.allSettled(used.flatMap((f) => variants.map((v) => document.fonts.load(`${v} 40px "${f.family}"`))));
      const { renderCardLayers } = await import("./render");
      const { width: W, height: H } = data.design;
      const keep = data.mode === "preview";
      const track = (r: Awaited<ReturnType<typeof renderCardLayers>>) =>
        urls.push(...[r.full, ...r.layers.map((l) => l.url)].filter((u): u is string => !!u && u.startsWith("blob:")));
      if (coverJson) {
        const r = await renderCardLayers(coverJson, W, H, values, keep);
        track(r);
        if (cancelled) return;
        setCoverLayers(r.layers);
      }
      for (let i = 0; i < pages.length; i++) {
        const r = await renderCardLayers(pages[i].canvas, W, H, values, keep);
        track(r);
        if (cancelled) return;
        if (i === 0) setImg(r.full);
        setPageLayers((ls) => ls.map((l, j) => (j === i ? r.layers : l)));
        setPageSpots((ls) => ls.map((l, j) => (j === i ? r.hotspots : l)));
        setPageSlots((ls) => ls.map((l, j) => (j === i ? r.slots : l)));
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [pages, coverJson, data.design, values, data.mode, used]);

  const songStarted = useRef(false);
  const autoPlay = useCallback(() => {
    if (songStarted.current) return;
    songStarted.current = true;
    music.autoStart();
  }, [music]);

  const open = () => {
    setOpened(true);
    // Lagu: mesti "dibuka kunci" dalam sentuhan ini supaya boleh dimainkan kemudian (iPhone)
    if (musicCfg.trigger === "open") {
      songStarted.current = true;
      music.start();
    } else {
      music.unlock();
      if (musicCfg.trigger === "delay") window.setTimeout(autoPlay, musicCfg.delay * 1000);
    }
    // Animasi objek bermula sejurus sebelum animasi buka kad tamat
    window.setTimeout(() => setRevealed(true), Math.max(0, openingMs(opening) - 250));
  };

  const onPageSeen = useCallback(
    (id: string) => {
      if (musicCfg.trigger === "page" && musicCfg.pageId === id) autoPlay();
    },
    [musicCfg, autoPlay],
  );

  const nav: { key: SheetKey; label: string; icon: typeof Phone; title: string }[] = [];
  if (d.startsAt) nav.push({ key: "kalendar", label: "Kalendar", icon: CalendarDays, title: "Simpan Tarikh" });
  if (d.venue?.name || d.venue?.address) nav.push({ key: "lokasi", label: "Lokasi", icon: MapPin, title: "Lokasi Majlis" });
  if (d.rsvp.enabled) nav.push({ key: "rsvp", label: "RSVP", icon: Send, title: "Sahkan Kehadiran" });
  if (d.wishesEnabled) nav.push({ key: "ucapan", label: "Ucapan", icon: MessageCircleHeart, title: "Ucapan Tetamu" });
  if (d.contacts.length) nav.push({ key: "hubungi", label: "Hubungi", icon: Phone, title: "Hubungi Tuan Rumah" });
  const current = nav.find((n) => n.key === sheet);

  // Butang dalam design: buka panel berkaitan (jika ada dalam kad) atau pautan web
  const onAction = (action: ButtonAction, url?: string) => {
    if (action === "url") {
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    if (action !== "none" && nav.some((n) => n.key === action)) setSheet(action);
  };
  const usable = (h: CardHotspot) => h.action === "url" || nav.some((n) => n.key === h.action);

  const vars = {
    "--card-surface": theme.surface,
    "--card-ink": theme.dark ? "#f4eee3" : "#1c1914",
    "--card-accent": theme.accent,
    "--card-on-accent": theme.onAccent,
    "--card-bg": theme.bg,
  } as React.CSSProperties;

  return (
    <div className={`card-root ${embedded ? "absolute" : "fixed"} inset-0 overflow-clip bg-[#0e0c0a]`} style={vars}>
      {/* Dalam editor (embedded) guna <link> biasa: <link precedence> menggantung (suspend) render sehingga CSS
          dimuat, dan ini menggantung seluruh editor. Font tetap ditunggu melalui document.fonts sebelum render. */}
      {fontCss && (embedded ? <link rel="stylesheet" href={fontCss} /> : <link rel="stylesheet" href={fontCss} precedence="default" />)}
      {faces && <style>{faces}</style>}

      {/* Latar kabur untuk skrin lebar (desktop / tablet) */}
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-3xl" />
      )}

      <div className="relative mx-auto flex h-full w-full max-w-[440px] flex-col overflow-clip shadow-2xl sm:my-0" style={{ background: theme.bg }}>
        <main ref={scroller} className="flex-1 overflow-y-auto overscroll-contain pb-32" style={{ color: "var(--card-ink)" }}>
          {pages.map((pg, i) => (
            <PageView
              key={pg.id}
              id={pg.id}
              layers={pageLayers[i]}
              hotspots={pageSpots[i].filter(usable)}
              onAction={onAction}
              width={data.design.width}
              height={data.design.height}
              bg={theme.bg}
              active={revealed}
              root={scroller}
              onSeen={onPageSeen}
              slots={pageSlots[i]}
              renderSlot={(slot, seen, k) => (
                <SlotView
                  key={k}
                  slot={slot}
                  seen={seen}
                  preview={data.mode === "preview"}
                  schedule={d.schedule ?? []}
                  gallery={data.gallery}
                  video={data.video}
                  wishes={wishList}
                  wishesOpen={d.wishesEnabled}
                  onWrite={() => setSheet("ucapan")}
                  onPhoto={setPhoto}
                />
              )}
              alt={i === 0 ? d.title || "Kad jemputan" : `${d.title || "Kad jemputan"}: ${pg.name}`}
            />
          ))}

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
          {sheet === "ucapan" && <WishesSheet data={data} list={wishList} onAdd={addWish} />}
          {sheet === "hubungi" && <ContactSheet data={data} />}
        </BottomSheet>

        {photo !== null && data.gallery.length > 0 && (
          <Lightbox photos={data.gallery} index={Math.min(photo, data.gallery.length - 1)} onIndex={setPhoto} onClose={() => setPhoto(null)} />
        )}

        {/* Skrin pembuka: "sampul" kad dengan animasi buka pilihan design */}
        <Cover
          opening={opening}
          opened={opened}
          onOpen={open}
          img={img}
          designed={coverJson ? { layers: coverLayers, width: data.design.width, height: data.design.height } : undefined}
          title={d.title || "Kad Jemputan"}
          date={d.startsAt ? fmtDate(d.startsAt) : undefined}
          guest={guest}
          preview={data.mode === "preview"}
        />
      </div>
    </div>
  );
}

// Satu halaman kad. Animasi bermula bila halaman kelihatan (selepas kad dibuka) dan tidak berulang.
function PageView({
  id,
  layers,
  hotspots,
  onAction,
  width,
  height,
  bg,
  active,
  root,
  onSeen,
  slots,
  renderSlot,
  alt,
}: {
  id: string;
  layers: CardLayer[] | null;
  hotspots: CardHotspot[];
  onAction: (a: ButtonAction, url?: string) => void;
  width: number;
  height: number;
  bg: string;
  active: boolean;
  root: React.RefObject<HTMLElement | null>;
  onSeen: (id: string) => void;
  slots: CardSlot[];
  renderSlot: (slot: CardSlot, seen: boolean, key: number) => React.ReactNode;
  alt: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !active || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          onSeen(id);
          io.disconnect();
        }
      },
      { root: root.current, threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active, seen, id, onSeen, root]);

  return (
    <div ref={ref} className="relative w-full" style={{ aspectRatio: `${width} / ${height}`, background: bg }}>
      {layers ? (
        <>
          <AnimatedDesign layers={layers} width={width} height={height} playing={seen} alt={alt} />
          {hotspots.map((h, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onAction(h.action, h.url)}
              aria-label={h.label || "Butang"}
              className="absolute z-10 rounded-2xl focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[var(--card-accent)] active:bg-black/5"
              style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%` }}
            />
          ))}
          {slots.map((s, i) => renderSlot(s, seen, i))}
        </>
      ) : (
        <div className="flex size-full items-center justify-center">
          <LoaderCircle className="size-8 animate-spin opacity-40" />
        </div>
      )}
    </div>
  );
}
