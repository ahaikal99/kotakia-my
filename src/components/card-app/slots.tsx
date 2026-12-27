"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Clapperboard, ImageIcon, MessageCircleHeart, PenLine, X } from "lucide-react";
import type { CardSlot } from "./render";
import type { ScheduleItem } from "@/lib/card-slots";

export type GuestWish = { id: string; name: string; message: string; at: string; mine?: boolean; pending?: boolean };

type SlotProps = {
  slot: CardSlot;
  seen: boolean;
  preview: boolean;
  schedule: ScheduleItem[];
  gallery: string[];
  video: string | null;
  wishes: GuestWish[];
  wishesOpen: boolean;
  onWrite: () => void;
  onPhoto: (index: number) => void;
};

// Kandungan sebenar di atas kawasan yang ditanda dalam design
export function SlotView(p: SlotProps) {
  const { slot } = p;
  return (
    <div
      className={`absolute z-10 transition duration-700 ease-out ${p.seen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
      style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.w}%`, height: `${slot.h}%` }}
    >
      {slot.kind === "schedule" && <ScheduleSlot items={p.schedule} />}
      {slot.kind === "gallery" && <GallerySlot photos={p.gallery} preview={p.preview} onPhoto={p.onPhoto} />}
      {slot.kind === "video" && <VideoSlot src={p.video} preview={p.preview} />}
      {slot.kind === "wishes" && <WishesSlot list={p.wishes} open={p.wishesOpen} onWrite={p.onWrite} />}
    </div>
  );
}

function Empty({ icon: Icon, children }: { icon: typeof ImageIcon; children: React.ReactNode }) {
  return (
    <div className="card-soft flex size-full flex-col items-center justify-center gap-2 rounded-3xl p-4 text-center text-sm opacity-80">
      <Icon className="size-7 opacity-60" />
      <p>{children}</p>
    </div>
  );
}

// ---------- Tentatif: senarai masa & acara (saiz huruf ikut lebar kawasan) ----------
function ScheduleSlot({ items }: { items: ScheduleItem[] }) {
  if (!items.length) return <Empty icon={CalendarClock}>Tentatif majlis akan dikemas kini</Empty>;
  return (
    <div className="size-full [container-type:size]">
      <ol className="flex size-full flex-col justify-evenly overflow-y-auto overscroll-contain text-center [scrollbar-width:none]" aria-label="Tentatif majlis">
        {items.map((it, i) => (
          <li key={i} className="py-[1.6cqw]">
            {it.time && (
              <p className="text-[clamp(10px,4.2cqw,15px)] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--card-accent)" }}>
                {it.time}
              </p>
            )}
            <p className="mt-[0.6cqw] break-words font-serif text-[clamp(14px,7cqw,26px)] font-semibold leading-tight">{it.title}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- Galeri: slaid gambar (leret) + titik ----------
function GallerySlot({ photos, preview, onPhoto }: { photos: string[]; preview: boolean; onPhoto: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  if (!photos.length)
    return <Empty icon={ImageIcon}>{preview ? "Gambar galeri pelanggan akan dipaparkan di sini" : "Gambar akan dikongsi tidak lama lagi"}</Empty>;

  return (
    <div className="relative size-full overflow-hidden rounded-3xl shadow-lg">
      <div
        ref={track}
        onScroll={onScroll}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) => (
          <button key={src} type="button" onClick={() => onPhoto(i)} aria-label={`Buka gambar ${i + 1} daripada ${photos.length}`} className="size-full shrink-0 snap-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" draggable={false} className="size-full select-none object-cover" />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button type="button" onClick={() => go(Math.max(0, index - 1))} disabled={index === 0} aria-label="Gambar sebelum" className="absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition disabled:opacity-0">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => go(Math.min(photos.length - 1, index + 1))} disabled={index === photos.length - 1} aria-label="Gambar seterusnya" className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition disabled:opacity-0">
            <ChevronRight className="size-5" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
            {photos.map((src, i) => (
              <span key={src} className={`h-1.5 rounded-full bg-white shadow transition-all ${i === index ? "w-4" : "w-1.5 opacity-60"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Paparan gambar penuh skrin (dibuka dari galeri)
export function Lightbox({ photos, index, onIndex, onClose }: { photos: string[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const prev = useCallback(() => onIndex(Math.max(0, index - 1)), [index, onIndex]);
  const next = useCallback(() => onIndex(Math.min(photos.length - 1, index + 1)), [index, onIndex, photos.length]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Gambar ${index + 1} daripada ${photos.length}`}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/90"
      onClick={onClose}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (dx > 50) prev();
        else if (dx < -50) next();
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photos[index]} alt="" className="max-h-full max-w-full select-none object-contain" onClick={(e) => e.stopPropagation()} />
      <button ref={closeRef} type="button" onClick={onClose} aria-label="Tutup" className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] grid size-10 place-items-center rounded-full bg-white/15 text-white">
        <X className="size-5" />
      </button>
      {photos.length > 1 && (
        <>
          <p className="absolute left-4 top-[calc(1.4rem+env(safe-area-inset-top))] text-sm text-white/80">
            {index + 1} / {photos.length}
          </p>
          <button type="button" onClick={(e) => (e.stopPropagation(), prev())} disabled={index === 0} aria-label="Gambar sebelum" className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white disabled:opacity-0">
            <ChevronLeft className="size-6" />
          </button>
          <button type="button" onClick={(e) => (e.stopPropagation(), next())} disabled={index === photos.length - 1} aria-label="Gambar seterusnya" className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white disabled:opacity-0">
            <ChevronRight className="size-6" />
          </button>
        </>
      )}
    </div>
  );
}

// ---------- Video: YouTube / Vimeo, berpusat & muat dalam kawasan (16:9) ----------
function VideoSlot({ src, preview }: { src: string | null; preview: boolean }) {
  if (!src) return <Empty icon={Clapperboard}>{preview ? "Video pra-perkahwinan pelanggan akan dipaparkan di sini" : "Video akan dikongsi tidak lama lagi"}</Empty>;
  return (
    <div className="flex size-full items-center justify-center [container-type:size]">
      <div className="aspect-video w-[min(100cqw,calc(100cqh*16/9))] overflow-hidden rounded-2xl bg-black shadow-lg">
        <iframe
          src={src}
          title="Video pra-perkahwinan"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full"
        />
      </div>
    </div>
  );
}

// ---------- Ucapan: senarai boleh skrol + butang tulis ----------
function WishesSlot({ list, open, onWrite }: { list: GuestWish[]; open: boolean; onWrite: () => void }) {
  return (
    <div className="card-sheet flex size-full flex-col overflow-hidden rounded-3xl shadow-lg">
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3.5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-60">{list.length} ucapan</p>
        {open && (
          <button type="button" onClick={onWrite} className="card-accent inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95">
            <PenLine className="size-3.5" /> Tulis ucapan
          </button>
        )}
      </div>
      {list.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 pb-4 text-center text-sm opacity-70">
          <MessageCircleHeart className="size-7 opacity-60" />
          {open ? "Jadilah yang pertama menghantar ucapan." : "Belum ada ucapan."}
        </div>
      ) : (
        <ul className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 pb-3">
          {list.map((w) => (
            <li key={w.id} className="card-soft rounded-2xl p-3.5">
              <p className="whitespace-pre-line break-words text-[14px] leading-relaxed">{w.message}</p>
              <p className="mt-1.5 text-xs font-semibold opacity-70">
                — {w.name}
                {w.pending && <span className="ml-2 font-normal opacity-80">(menunggu semakan)</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
