"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Music, VolumeX } from "lucide-react";

// Lagu latar kad. Pelayar telefon hanya membenarkan audio selepas sentuhan pengguna,
// jadi play() dipanggil terus dalam pengendali klik "Buka Kad" (lihat start()).
export function useBackgroundMusic(url: string | undefined, startAt = 0) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(false); // tetamu mahu muzik (bukan dijeda oleh sistem)
  const userOff = useRef(false); // tetamu sendiri matikan: jangan main automatik lagi
  const unlocking = useRef(false);

  useEffect(() => {
    if (!url) return;
    const a = new Audio(url);
    a.preload = "auto";
    a.onplay = () => !unlocking.current && setPlaying(true);
    a.onpause = () => !unlocking.current && setPlaying(false);
    // Ulang dari titik mula (bukan dari 0)
    a.onended = () => {
      a.currentTime = startAt;
      void a.play().catch(() => {});
    };
    a.onloadedmetadata = () => {
      if (a.paused && a.currentTime < startAt) a.currentTime = startAt;
    };
    audio.current = a;
    const onVis = () => {
      if (document.hidden) a.pause();
      else if (wanted.current) void a.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      a.pause();
      a.src = "";
      audio.current = null;
    };
  }, [url, startAt]);

  const play = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    wanted.current = true;
    if (a.currentTime < startAt) a.currentTime = startAt;
    // Naik perlahan supaya tidak mengejutkan
    a.volume = 0;
    void a.play().then(
      () => {
        const t = setInterval(() => {
          a.volume = Math.min(1, a.volume + 0.08);
          if (a.volume >= 1) clearInterval(t);
        }, 80);
      },
      () => (wanted.current = false),
    );
  }, [startAt]);

  return useMemo(
    () => ({
      playing,
      start: play,
      // Main tanpa sentuhan (pencetus masa/halaman), kecuali tetamu sudah matikan
      autoStart() {
        if (!userOff.current) play();
      },
      // Panggil dalam sentuhan pengguna: benarkan audio dimainkan kemudian (iPhone/Safari)
      unlock() {
        const a = audio.current;
        if (!a) return;
        unlocking.current = true;
        a.muted = true;
        void a
          .play()
          .then(() => a.pause())
          .catch(() => {})
          .finally(() => {
            a.muted = false;
            a.currentTime = startAt;
            unlocking.current = false;
          });
      },
      toggle() {
        const a = audio.current;
        if (!a) return;
        if (a.paused) {
          userOff.current = false;
          play();
        } else {
          wanted.current = false;
          userOff.current = true;
          a.pause();
        }
      },
    }),
    [playing, play, startAt],
  );
}

export function MusicButton({ playing, onToggle, title }: { playing: boolean; onToggle: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={playing}
      aria-label={playing ? `Matikan lagu: ${title}` : `Mainkan lagu: ${title}`}
      title={title}
      className="card-nav card-fade-in absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 flex size-11 items-center justify-center rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.18)] backdrop-blur-xl transition active:scale-95"
    >
      {playing ? (
        <span className="card-accent flex size-8 items-center justify-center rounded-full motion-safe:animate-[spin_4s_linear_infinite]">
          <Music className="size-4" />
        </span>
      ) : (
        <VolumeX className="size-5 opacity-70" />
      )}
    </button>
  );
}
