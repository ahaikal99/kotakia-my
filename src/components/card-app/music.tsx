"use client";

import { useEffect, useRef, useState } from "react";
import { Music, VolumeX } from "lucide-react";

// Lagu latar kad. Pelayar telefon hanya membenarkan audio selepas sentuhan pengguna,
// jadi play() dipanggil terus dalam pengendali klik "Buka Kad" (lihat start()).
export function useBackgroundMusic(url: string | undefined) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(false); // tetamu mahu muzik (bukan dijeda oleh sistem)

  useEffect(() => {
    if (!url) return;
    const a = new Audio(url);
    a.loop = true;
    a.preload = "auto";
    a.onplay = () => setPlaying(true);
    a.onpause = () => setPlaying(false);
    audio.current = a;
    // Jeda bila tetamu tukar app / kunci skrin, sambung bila kembali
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
  }, [url]);

  const play = () => {
    const a = audio.current;
    if (!a) return;
    wanted.current = true;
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
  };

  return {
    playing,
    start: play,
    toggle() {
      const a = audio.current;
      if (!a) return;
      if (a.paused) play();
      else {
        wanted.current = false;
        a.pause();
      }
    },
  };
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
