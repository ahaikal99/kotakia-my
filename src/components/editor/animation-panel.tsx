"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type Canvas, FabricImage, type FabricObject, type StaticCanvas, Textbox } from "fabric";
import { Pause, Play, RotateCcw, Sparkles, Trash2, Wand2, X } from "lucide-react";
import {
  DEFAULT_ANIM,
  ENTRANCES,
  LOOPS,
  OPENINGS,
  parseAnim,
  type EntranceId,
  type LoopId,
  type ObjAnim,
  type OpeningId,
} from "@/lib/card-animation";
import { SAMPLE_DETAILS } from "@/lib/card-schema";
import type { CardAppData } from "@/lib/public-card";
import { CardApp } from "@/components/card-app/card-app";
import type { EditorApi } from "./editor";
import { FIELDS, type EditorFont, type EditorSong } from "./constants";
import type { StoredDesign } from "@/lib/templates";
import { MUSIC_TRIGGERS, type MusicTrigger } from "@/lib/card-design";
import { fmtDuration } from "@/lib/song-format";
import { confirmDialog } from "@/components/ui/dialogs";

const selectCls = "w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-gold-400";
const sec = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function Range({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-xs text-muted">
        {label} <span className="tabular-nums text-ink">{sec(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-gold-600" aria-label={label} />
    </label>
  );
}

// ---------- Animasi objek dipilih ----------
export function ObjectAnimation({ api, obj, change }: { api: EditorApi; obj: FabricObject; change: () => void }) {
  const [a, setA] = useState<ObjAnim>(() => parseAnim(obj.get("anim")) ?? { ...DEFAULT_ANIM, in: "none" });
  const isText = obj instanceof Textbox;
  const active = a.in !== "none" || a.loop !== "none";

  const update = (patch: Partial<ObjAnim>) => {
    const next = { ...a, ...patch };
    setA(next);
    obj.set("anim", next.in === "none" && next.loop === "none" ? null : next);
    change();
  };
  const hint = ENTRANCES.find((e) => e.id === a.in)?.hint;

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs text-muted">Animasi masuk</span>
        <select value={a.in} onChange={(e) => update({ in: e.target.value as EntranceId })} className={selectCls} aria-label="Animasi masuk">
          {ENTRANCES.filter((e) => e.id !== "typewriter" || isText).map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
        {hint && <span className="mt-1 block text-[11px] leading-snug text-muted">{hint}</span>}
      </label>
      {a.in !== "none" && (
        <>
          <Range label="Tempoh" value={a.dur} min={200} max={4000} step={100} onChange={(v) => update({ dur: v })} />
          <Range label="Mula selepas" value={a.delay} min={0} max={6000} step={100} onChange={(v) => update({ delay: v })} />
        </>
      )}
      <label className="block">
        <span className="mb-1 block text-xs text-muted">Animasi berulang</span>
        <select value={a.loop} onChange={(e) => update({ loop: e.target.value as LoopId })} className={selectCls} aria-label="Animasi berulang">
          {LOOPS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      {a.loop !== "none" && <Range label="Kelajuan pusingan" value={a.loopDur} min={800} max={10000} step={100} onChange={(v) => update({ loopDur: v })} />}
      {active && (
        <button
          type="button"
          onClick={api.openAnimPreview}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-ink-soft"
        >
          <Play className="size-3.5" /> Pratonton animasi
        </button>
      )}
    </div>
  );
}

// ---------- Animasi keseluruhan kad (tiada objek dipilih) ----------
export function CanvasAnimation({ api }: { api: EditorApi }) {
  const c = api.canvas;
  const count = c.getObjects().filter((o) => parseAnim(o.get("anim"))).length;
  const desc = OPENINGS.find((o) => o.id === api.opening)?.desc;

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs text-muted">Animasi buka kad</span>
        <select value={api.opening} onChange={(e) => api.setOpening(e.target.value as OpeningId)} className={selectCls} aria-label="Animasi buka kad">
          {OPENINGS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {desc && <span className="mt-1 block text-[11px] text-muted">{desc}</span>}
      </label>
      <p className="text-xs text-muted">
        <span className="font-semibold text-ink">{count}</span> objek beranimasi. Pilih objek untuk ubah animasinya.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            autoAnimate(c, api.fonts);
            api.commit();
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-2 text-xs font-semibold hover:border-gold-300"
          title="Beri animasi masuk kepada semua objek ikut susunan atas ke bawah"
        >
          <Wand2 className="size-3.5 text-gold-700" /> Automatik
        </button>
        <button
          type="button"
          disabled={!count}
          onClick={async () => {
            if (!(await confirmDialog({ title: "Buang semua animasi objek?", message: "Animasi pada setiap elemen dalam halaman ini akan dibuang.", confirmLabel: "Buang", danger: true }))) return;
            c.getObjects().forEach((o) => o.set("anim", null));
            api.commit();
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-2 text-xs font-semibold hover:border-red-200 hover:text-red-600 disabled:opacity-40"
        >
          <Trash2 className="size-3.5" /> Buang semua
        </button>
      </div>
      <button
        type="button"
        onClick={api.openAnimPreview}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-ink-soft"
      >
        <Play className="size-3.5" /> Pratonton animasi
      </button>
    </div>
  );
}

// Animasi automatik: objek disusun atas ke bawah, setiap satu muncul selepas yang sebelumnya
export function autoAnimate(canvas: Canvas | StaticCanvas, fonts: EditorFont[]) {
  const W = canvas.width, H = canvas.height;
  const script = new Set(fonts.filter((f) => f.group === "Tulisan tangan").map((f) => f.family));
  const items = canvas
    .getObjects()
    .filter((o) => o.visible !== false)
    .map((o) => ({ o, r: o.getBoundingRect() }))
    .sort((a, b) => a.r.top + a.r.height / 2 - (b.r.top + b.r.height / 2));
  let step = 0;
  for (const { o, r } of items) {
    const area = (r.width * r.height) / (W * H);
    let anim: ObjAnim;
    if (area > 0.6) {
      // Latar / bingkai besar: pudar awal
      anim = { ...DEFAULT_ANIM, in: "fade", dur: 1200, delay: 0 };
    } else {
      const delay = Math.min(5000, 200 + step * 220);
      step++;
      if (o instanceof Textbox) {
        const isScript = script.has(o.fontFamily as string);
        anim = isScript
          ? { ...DEFAULT_ANIM, in: "wipe", dur: 1400, delay }
          : { ...DEFAULT_ANIM, in: o.fontSize >= 90 ? "zoom-out" : "slide-up", dur: 900, delay };
      } else if (o instanceof FabricImage) {
        anim = { ...DEFAULT_ANIM, in: "zoom-in", dur: 1000, delay };
      } else {
        // Hiasan kecil: melantun & terapung perlahan
        const small = area < 0.02;
        anim = { ...DEFAULT_ANIM, in: small ? "pop" : "fade", dur: small ? 700 : 1000, delay, loop: small ? "float" : "none", loopDur: 3200 };
      }
    }
    o.set("anim", anim);
  }
}

// ---------- Pratonton: app kad sebenar dalam bingkai telefon ----------
export function AnimationPreview({
  design,
  fonts,
  song,
  onClose,
}: {
  design: StoredDesign;
  fonts: EditorFont[];
  song: EditorSong | null;
  onClose: () => void;
}) {
  const [run, setRun] = useState(0);
  const data = useMemo<CardAppData>(
    () => ({
      slug: "pratonton",
      mode: "preview",
      design,
      values: Object.fromEntries(FIELDS.map((f) => [f.key, f.sample])),
      details: SAMPLE_DETAILS,
      fonts: fonts.map((f) => ({ family: f.family, source: f.source, googleSpec: f.googleSpec, fileUrl: f.fileUrl })),
      wishes: [],
      attendingCount: 0,
      showBranding: false,
      brandName: "",
      song: song ? { title: song.title, artist: song.artist, url: song.url } : null,
      gallery: [],
      video: null,
    }),
    [design, fonts, song],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" role="dialog" aria-modal="true" aria-label="Pratonton animasi">
      <div className="absolute inset-0 bg-ink/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex items-center gap-6">
        <div className="relative h-[min(800px,calc(100vh-48px))] aspect-[390/800] overflow-hidden rounded-[44px] border-[10px] border-[#111] bg-black shadow-2xl">
          <CardApp key={run} data={data} guest="Tetamu Contoh" embedded />
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => setRun((r) => r + 1)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold shadow hover:bg-cream">
            <RotateCcw className="size-4" /> Main semula
          </button>
          <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20">
            <X className="size-4" /> Tutup
          </button>
          <p className="mt-2 max-w-48 text-xs leading-relaxed text-white/60">
            <Sparkles className="mr-1 inline size-3.5" />
            Tekan &ldquo;Buka Kad&rdquo; untuk lihat animasi buka kad dan animasi objek, seperti yang tetamu lihat.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------- Lagu latar & bila ia dimainkan ----------
export function CanvasMusic({ api }: { api: EditorApi }) {
  const m = api.music;
  const song = api.songs.find((x) => x.id === m.songId);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = song?.url;
  useEffect(() => {
    if (!url) return;
    const a = new Audio(url);
    a.onplay = () => setPlaying(true);
    a.onpause = () => setPlaying(false);
    audio.current = a;
    return () => {
      a.pause();
      a.src = "";
      audio.current = null;
    };
  }, [url]);
  const set = (patch: Partial<typeof m>) => api.setMusic({ ...m, ...patch });
  const contentPages = api.pages.filter((p) => p.kind !== "cover");

  if (!api.songs.length) {
    return (
      <p className="rounded-xl bg-cream p-3 text-xs leading-relaxed text-muted">
        Belum ada lagu aktif. Muat naik lagu di menu <b>Studio Design → Lagu</b> dahulu.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs text-muted">Lagu</span>
        <div className="flex gap-2">
          <select value={m.songId ?? ""} onChange={(e) => set({ songId: e.target.value || undefined })} className={selectCls} aria-label="Lagu latar">
            <option value="">Tiada lagu</option>
            {api.songs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} ({fmtDuration(x.durationSec)})
              </option>
            ))}
          </select>
          {song && (
            <button
              type="button"
              aria-label={playing ? "Jeda lagu" : "Dengar lagu"}
              onClick={() => {
                const a = audio.current;
                if (!a) return;
                if (!a.paused) return a.pause();
                a.currentTime = m.startAt;
                void a.play().catch(() => {});
              }}
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink text-white hover:bg-ink-soft"
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
          )}
        </div>
      </label>
      {song && (
        <>
          <label className="block">
            <span className="mb-1 block text-xs text-muted">Bila lagu dimainkan</span>
            <select value={m.trigger} onChange={(e) => set({ trigger: e.target.value as MusicTrigger })} className={selectCls} aria-label="Bila lagu dimainkan">
              {MUSIC_TRIGGERS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] text-muted">{MUSIC_TRIGGERS.find((t) => t.id === m.trigger)?.desc}</span>
          </label>
          {m.trigger === "delay" && (
            <Range label="Mula selepas kad dibuka" value={m.delay * 1000} min={0} max={30000} step={500} onChange={(v) => set({ delay: v / 1000 })} />
          )}
          {m.trigger === "page" && (
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Halaman</span>
              <select value={m.pageId ?? ""} onChange={(e) => set({ pageId: e.target.value || undefined })} className={selectCls} aria-label="Halaman mula lagu">
                <option value="">Pilih halaman…</option>
                {contentPages.map((p, i) => (
                  <option key={p.id} value={p.id}>
                    {i + 1} · {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Range
            label="Mula lagu dari saat ke"
            value={m.startAt * 1000}
            min={0}
            max={Math.max(0, ((song.durationSec ?? 60) - 1) * 1000)}
            step={1000}
            onChange={(v) => {
              set({ startAt: v / 1000 });
              if (audio.current) audio.current.currentTime = v / 1000;
            }}
          />
          <p className="text-[11px] leading-snug text-muted">Lagu berulang dari titik mula. Tetamu boleh matikan lagu dengan butang muzik.</p>
        </>
      )}
    </div>
  );
}
