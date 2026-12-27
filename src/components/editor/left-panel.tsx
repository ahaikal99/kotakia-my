"use client";

import { useRef, useState } from "react";
import { FabricImage, type FabricObject } from "fabric";
import {
  Braces,
  ChevronDown,
  ChevronUp,
  Circle as CircleIcon,
  Clapperboard,
  Diamond,
  Eye,
  EyeOff,
  Frame,
  GripVertical,
  ImagePlus,
  Images,
  Layers,
  LayoutTemplate,
  ListOrdered,
  Lock,
  MessageCircleHeart,
  LockOpen,
  Minus,
  PaintBucket,
  Shapes,
  Square,
  SquareRoundCorner,
  Star,
  Triangle,
  Type,
  Upload,
  Wallpaper,
  Sparkles,
} from "lucide-react";
import type { EditorApi } from "./editor";
import { parseAnim } from "@/lib/card-animation";
import { BUTTON_STYLES } from "@/lib/card-button";
import { deriveTheme } from "@/components/card-app/theme";
import { makeButton } from "./button";
import { makeSlot } from "./slot";
import { SLOT_KINDS } from "@/lib/card-slots";
import { uploadAsset } from "@/lib/library-actions";
import { BACKGROUNDS, CANVAS_SIZES, FIELDS } from "./constants";
import { fadeStops, parseHex, readFade, toHex, type FadeGradient } from "./color";
import {
  applyLock,
  detectFields,
  makeField,
  makeImage,
  makeShape,
  makeText,
  objectLabel,
  setBackground,
  STARTERS,
  type ShapeKind,
  type TextKind,
} from "./fabric-utils";

type Tab = "template" | "teks" | "elemen" | "gambar" | "latar" | "medan" | "lapisan";

const TABS: { id: Tab; label: string; icon: typeof Type }[] = [
  { id: "template", label: "Template", icon: LayoutTemplate },
  { id: "teks", label: "Teks", icon: Type },
  { id: "elemen", label: "Elemen", icon: Shapes },
  { id: "gambar", label: "Gambar", icon: ImagePlus },
  { id: "latar", label: "Latar", icon: PaintBucket },
  { id: "medan", label: "Medan", icon: Braces },
  { id: "lapisan", label: "Lapisan", icon: Layers },
];

export function LeftPanel({ api }: { api: EditorApi }) {
  const [tab, setTab] = useState<Tab>("template");

  return (
    <aside className="flex w-[340px] shrink-0 border-r border-line bg-white">
      <nav className="flex w-[72px] shrink-0 flex-col items-center gap-1 border-r border-line bg-cream/60 py-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex w-16 flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-medium transition ${
                active ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-muted hover:bg-white/70 hover:text-ink"
              }`}
            >
              <Icon className={`size-5 ${active ? "text-gold-600" : ""}`} />
              {t.label}
            </button>
          );
        })}
      </nav>
      <div className="min-w-0 flex-1 overflow-y-auto p-4">
        {tab === "template" && <TemplateTab api={api} />}
        {tab === "teks" && <TextTab api={api} />}
        {tab === "elemen" && <ElementsTab api={api} />}
        {tab === "gambar" && <ImagesTab api={api} />}
        {tab === "latar" && <BackgroundTab api={api} />}
        {tab === "medan" && <FieldsTab api={api} />}
        {tab === "lapisan" && <LayersTab api={api} />}
      </div>
    </aside>
  );
}

function Heading({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-3">
      <h3 className="text-sm font-semibold">{children}</h3>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

// ---------- Template ----------
function TemplateTab({ api }: { api: EditorApi }) {
  return (
    <div className="space-y-6">
      <div>
        <Heading sub="Mula dengan susun atur siap, kemudian ubah suai">Template permulaan</Heading>
        <div className="grid grid-cols-2 gap-3">
          {STARTERS.map((s) => (
            <button key={s.id} type="button" onClick={() => api.loadStarter(s.id)} className="group text-left">
              <div
                className={`flex aspect-[9/14] items-center justify-center rounded-xl ${s.preview} ring-1 ring-line transition group-hover:ring-2 group-hover:ring-gold-400`}
              >
                <span className={`font-serif text-lg font-semibold ${s.id === "korporat" ? "text-gold-300" : "text-ink/70"}`}>
                  {s.id === "blank" ? "+" : s.name.split(" ")[0]}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium">{s.name}</p>
              <p className="text-[11px] text-muted">{s.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <Heading sub="Saiz kanvas design">Saiz kad</Heading>
        <div className="space-y-2">
          {CANVAS_SIZES.map((s) => {
            const active = api.size.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => !active && api.changeSize(s)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                  active ? "border-gold-400 bg-gold-50" : "border-line hover:border-gold-300"
                }`}
              >
                <span
                  className="shrink-0 rounded-sm border-2 border-current text-gold-600"
                  style={{ width: (s.width / s.height) * 28, height: 28 }}
                />
                <span>
                  <span className="block text-sm font-medium">{s.label}</span>
                  <span className="block text-[11px] text-muted">{s.note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Teks ----------
function TextTab({ api }: { api: EditorApi }) {
  const W = api.size.width;
  const items: { kind: TextKind; label: string; cls: string }[] = [
    { kind: "heading", label: "Tambah tajuk", cls: "font-serif text-2xl font-bold" },
    { kind: "subheading", label: "TAMBAH SUB TAJUK", cls: "text-xs font-semibold tracking-[0.25em]" },
    { kind: "body", label: "Tambah teks biasa", cls: "text-sm" },
    { kind: "script", label: "Tulisan Indah", cls: "text-3xl [font-family:'Great_Vibes',cursive]" },
  ];
  return (
    <div>
      <Heading sub="Klik untuk tambah, kemudian klik dua kali pada kanvas untuk edit">Teks</Heading>
      <div className="space-y-2">
        {items.map((i) => (
          <button
            key={i.kind}
            type="button"
            onClick={() => api.add(makeText(i.kind, W))}
            className="flex w-full items-center rounded-xl border border-line px-4 py-3 text-left transition hover:border-gold-300 hover:bg-cream/50"
          >
            <span className={i.cls}>{i.label}</span>
          </button>
        ))}
      </div>
      <p className="mt-5 rounded-xl bg-gold-50 p-3 text-xs leading-relaxed text-gold-800">
        Untuk teks yang pelanggan perlu isi sendiri (nama, tarikh, lokasi), guna tab <b>Medan</b>.
      </p>
    </div>
  );
}

// ---------- Elemen ----------
function ElementsTab({ api }: { api: EditorApi }) {
  const shapes: { kind: ShapeKind; label: string; icon: React.ReactNode }[] = [
    { kind: "rect", label: "Segi empat", icon: <Square className="size-7" /> },
    { kind: "rounded", label: "Bucu bulat", icon: <SquareRoundCorner className="size-7" /> },
    { kind: "circle", label: "Bulatan", icon: <CircleIcon className="size-7" /> },
    { kind: "triangle", label: "Segi tiga", icon: <Triangle className="size-7" /> },
    { kind: "star", label: "Bintang", icon: <Star className="size-7" /> },
    { kind: "diamond", label: "Berlian", icon: <Diamond className="size-7" /> },
    { kind: "line", label: "Garisan", icon: <Minus className="size-7" /> },
  ];
  const decor: { kind: ShapeKind; label: string; icon: React.ReactNode }[] = [
    { kind: "frame", label: "Bingkai", icon: <Frame className="size-7" /> },
    {
      kind: "arch",
      label: "Gerbang",
      icon: (
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 21V10a7 7 0 0 1 14 0v11z" />
        </svg>
      ),
    },
    {
      kind: "divider",
      label: "Pembahagi",
      icon: (
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M2 12h7M15 12h7" />
          <path d="m12 9 3 3-3 3-3-3z" fill="currentColor" />
        </svg>
      ),
    },
  ];
  const grid = (list: typeof shapes) => (
    <div className="grid grid-cols-3 gap-2">
      {list.map((s) => (
        <button
          key={s.kind}
          type="button"
          onClick={() => api.add(makeShape(s.kind))}
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-line text-gold-600 transition hover:border-gold-300 hover:bg-cream/50"
        >
          {s.icon}
          <span className="text-[11px] text-muted">{s.label}</span>
        </button>
      ))}
    </div>
  );
  return (
    <div className="space-y-6">
      <div>
        <Heading>Bentuk</Heading>
        {grid(shapes)}
      </div>
      <div>
        <Heading sub="Hiasan biasa untuk kad jemputan">Bingkai & hiasan</Heading>
        {grid(decor)}
      </div>
      <div>
        <Heading sub="Klik dua kali untuk tukar teks. Boleh buka RSVP, lokasi, pautan dan lain-lain">Butang</Heading>
        <div className="grid grid-cols-2 gap-2">
          {BUTTON_STYLES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                // Warna ikut tema design halaman semasa
                const accent = deriveTheme(api.canvas.toJSON() as Record<string, unknown>).accent;
                api.add(makeButton(b.id, { accent, text: api.currentPage.kind === "cover" ? "Buka Kad" : "Sahkan Kehadiran" }));
              }}
              className="flex flex-col items-center gap-2 rounded-xl border border-line px-2 py-3 transition hover:border-gold-300 hover:bg-cream/50"
            >
              <span
                className={`px-3 py-1.5 text-[11px] font-semibold ${b.id === "pill" ? "rounded-full" : "rounded-md"} ${
                  b.id === "outline" ? "border-2 border-gold-500 text-gold-700" : b.id === "soft" ? "bg-gold-100 text-gold-800" : "bg-gold-500 text-white"
                }`}
              >
                Butang
              </span>
              <span className="text-[11px] text-muted">{b.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <Heading sub="Kotak ini diganti dengan kandungan sebenar pada kad tetamu. Boleh dialih & diubah saiz">Kandungan kad</Heading>
        <div className="space-y-2">
          {SLOT_KINDS.map((k) => {
            const Icon = { schedule: ListOrdered, gallery: Images, video: Clapperboard, wishes: MessageCircleHeart }[k.id];
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  const t = deriveTheme(api.canvas.toJSON() as Record<string, unknown>);
                  api.add(makeSlot(k.id, api.size.width, api.size.height, t.accent, t.dark ? "#f4eee3" : "#1c1914"));
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition hover:border-gold-300 hover:bg-cream/50"
              >
                <Icon className="size-5 shrink-0 text-gold-600" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{k.label}</span>
                  <span className="block text-[11px] text-muted">{k.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- Gambar ----------
const KIND_LABEL: Record<string, string> = { hiasan: "Hiasan", bingkai: "Bingkai", latar: "Latar", ikon: "Ikon", foto: "Foto" };

function ImagesTab({ api }: { api: EditorApi }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"normal" | "bg">("normal");
  const [kind, setKind] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const insert = async (url: string, asBg: boolean) => {
    const W = api.size.width;
    const H = api.size.height;
    const img = await makeImage(url, W);
    if (asBg) {
      const s = Math.max(W / img.width, H / img.height);
      img.set({ scaleX: s, scaleY: s, left: W / 2, top: H / 2, name: "Gambar latar" });
      applyLock(img, true);
      api.canvas.add(img);
      api.canvas.sendObjectToBack(img);
      api.canvas.requestRenderAll();
      api.commit();
    } else {
      api.add(img);
    }
  };

  // Muat naik ke pustaka aset (storan server), kemudian masukkan ke kanvas guna URL
  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", mode === "bg" ? "latar" : "hiasan");
    const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
      const u = URL.createObjectURL(file);
      const im = new window.Image();
      im.onload = () => { resolve({ w: im.naturalWidth, h: im.naturalHeight }); URL.revokeObjectURL(u); };
      im.onerror = () => { resolve(null); URL.revokeObjectURL(u); };
      im.src = u;
    });
    if (dims) {
      fd.set("width", String(dims.w));
      fd.set("height", String(dims.h));
    }
    const r = await uploadAsset(fd);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    api.addAsset({ id: r.data.id, name: file.name.replace(/\.[^.]+$/, ""), kind: mode === "bg" ? "latar" : "hiasan", url: r.data.url });
    await insert(r.data.url, mode === "bg");
  };

  const kinds = [...new Set(api.assets.map((a) => a.kind))];
  const list = api.assets.filter((a) => kind === "all" || a.kind === kind);

  return (
    <div className="space-y-5">
      <Heading sub="PNG, JPG, WEBP, SVG atau GIF. Maksimum 5MB. Disimpan ke pustaka aset.">Muat naik gambar</Heading>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        hidden
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="grid grid-cols-2 gap-2">
        {([["normal", "Gambar / hiasan", Upload], ["bg", "Gambar latar penuh", Wallpaper]] as const).map(([m, label, Icon]) => (
          <button
            key={m}
            type="button"
            disabled={busy}
            onClick={() => {
              setMode(m);
              inputRef.current?.click();
            }}
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line px-3 py-5 text-xs font-medium text-muted transition hover:border-gold-300 hover:text-ink disabled:opacity-50"
          >
            <Icon className="size-5 text-gold-600" />
            {busy && mode === m ? "Memuat naik..." : label}
          </button>
        ))}
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      <div>
        <Heading sub="Klik untuk tambah. Aset jenis Latar dipasang sebagai latar penuh.">Pustaka aset ({api.assets.length})</Heading>
        {kinds.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {["all", ...kinds].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${kind === k ? "bg-ink text-white" : "bg-cream text-muted hover:text-ink"}`}
              >
                {k === "all" ? "Semua" : KIND_LABEL[k] ?? k}
              </button>
            ))}
          </div>
        )}
        {list.length === 0 ? (
          <p className="rounded-xl bg-cream p-4 text-center text-xs text-muted">
            Pustaka kosong. Muat naik di sini atau di menu <b>Aset & Gambar</b>.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {list.map((a) => (
              <button
                key={a.id}
                type="button"
                title={a.name}
                onClick={() => insert(a.url, a.kind === "latar")}
                className="checker flex aspect-square items-center justify-center overflow-hidden rounded-lg p-1.5 ring-1 ring-line hover:ring-2 hover:ring-gold-400"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.url} alt={a.name} loading="lazy" className="max-h-full max-w-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Latar ----------
type BgValue = string | { from: string; to: string };

/** Baca latar kanvas: warna rata atau gradient atas -> bawah */
function readBg(bg: unknown): BgValue {
  if (typeof bg === "string") return bg;
  const stops = (bg as { colorStops?: { offset: number; color: string }[] } | null)?.colorStops;
  if (stops?.length) {
    const sorted = [...stops].sort((a, b) => a.offset - b.offset);
    const hex = (c: string) => (parseHex(c) ? toHex(parseHex(c)!) : "#ffffff");
    return { from: hex(sorted[0].color), to: hex(sorted[sorted.length - 1].color) };
  }
  return "#ffffff";
}

function BackgroundTab({ api }: { api: EditorApi }) {
  const value = readBg(api.canvas.backgroundColor);
  const isGrad = typeof value !== "string";
  const solid = typeof value === "string" && parseHex(value) ? toHex(parseHex(value)!) : "#ffffff";
  const fadeState = isGrad ? readFade(value.from, value.to) : { base: solid, fadeTop: true, amount: 0.8 };
  const [custom, setCustom] = useState(false);

  // Ubah langsung (pratonton) & simpan ke sejarah bila selesai
  const apply = (v: BgValue, commit = false) => {
    setBackground(api.canvas, v);
    api.canvas.requestRenderAll();
    if (commit) api.commit();
    else api.refresh();
  };
  const applyFade = (patch: Partial<FadeGradient>, commit = false) => apply(fadeStops({ ...fadeState, ...patch }), commit);

  return (
    <div className="space-y-5">
      <div>
        <Heading>Warna latar</Heading>
        <div className="mb-3 grid grid-cols-2 rounded-xl border border-line p-1 text-sm">
          {([
            [false, "Warna rata"],
            [true, "Gradient"],
          ] as const).map(([g, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={isGrad === g}
              onClick={() => (g ? (!isGrad && apply(fadeStops(fadeState), true)) : isGrad && apply(fadeState.base, true))}
              className={`rounded-lg py-1.5 font-medium transition ${isGrad === g ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {!isGrad ? (
          <label className="flex items-center gap-3 rounded-xl border border-line p-3 text-sm">
            <input
              type="color"
              value={solid}
              onChange={(e) => apply(e.target.value)}
              onBlur={api.commit}
              className="size-9 cursor-pointer rounded-lg border-0 bg-transparent"
            />
            <span>
              <span className="block font-medium">Warna sendiri</span>
              <span className="font-mono text-xs text-muted">{solid}</span>
            </span>
          </label>
        ) : (
          <div className="space-y-3 rounded-xl border border-line p-3 text-sm">
            <div className="flex items-center gap-3">
              <div
                aria-hidden
                className="h-16 w-10 shrink-0 rounded-lg ring-1 ring-line"
                style={{ background: `linear-gradient(${value.from}, ${value.to})` }}
              />
              {!custom ? (
                <label className="flex flex-1 items-center gap-3">
                  <input
                    type="color"
                    aria-label="Warna utama"
                    value={fadeState.base}
                    onChange={(e) => applyFade({ base: e.target.value })}
                    onBlur={api.commit}
                    className="size-9 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <span>
                    <span className="block font-medium">Warna utama</span>
                    <span className="font-mono text-xs text-muted">{fadeState.base}</span>
                  </span>
                </label>
              ) : (
                <div className="flex flex-1 flex-col gap-2">
                  {([
                    ["from", "Warna atas"],
                    ["to", "Warna bawah"],
                  ] as const).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={label}
                        value={value[k]}
                        onChange={(e) => apply({ ...value, [k]: e.target.value })}
                        onBlur={api.commit}
                        className="size-7 cursor-pointer rounded-md border-0 bg-transparent"
                      />
                      <span className="text-xs">
                        {label} <span className="font-mono text-muted">{value[k]}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {!custom && (
              <>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted">Arah</p>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      [true, "Pudar di atas", "pekat ke bawah"],
                      [false, "Pekat di atas", "pudar ke bawah"],
                    ] as const).map(([top, label, sub]) => {
                      const stops = fadeStops({ ...fadeState, fadeTop: top });
                      const on = fadeState.fadeTop === top;
                      return (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={on}
                          onClick={() => applyFade({ fadeTop: top }, true)}
                          className={`flex items-center gap-2 rounded-lg border p-2 text-left transition ${on ? "border-gold-400 bg-gold-50" : "border-line hover:border-gold-300"}`}
                        >
                          <span aria-hidden className="h-9 w-5 shrink-0 rounded ring-1 ring-black/5" style={{ background: `linear-gradient(${stops.from}, ${stops.to})` }} />
                          <span className="min-w-0 leading-tight">
                            <span className="block text-xs font-semibold">{label}</span>
                            <span className="block text-[11px] text-muted">{sub}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1.5 flex justify-between text-xs font-medium text-muted">
                    Tahap pudar <span className="tabular-nums text-ink">{Math.round(fadeState.amount * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(fadeState.amount * 100)}
                    onChange={(e) => applyFade({ amount: Number(e.target.value) / 100 })}
                    onPointerUp={api.commit}
                    onKeyUp={api.commit}
                    className="w-full accent-gold-600"
                  />
                </label>
              </>
            )}

            <div className="flex items-center justify-between border-t border-line pt-2 text-xs">
              <button type="button" onClick={() => apply({ from: value.to, to: value.from }, true)} className="font-semibold text-gold-700 hover:underline">
                Terbalikkan arah
              </button>
              <button type="button" onClick={() => setCustom((c) => !c)} className="text-muted hover:text-ink">
                {custom ? "Guna warna utama" : "Pilih dua warna sendiri"}
              </button>
            </div>
          </div>
        )}
      </div>
      <div>
        <Heading>Pilihan siap</Heading>
        <div className="grid grid-cols-4 gap-2">
          {BACKGROUNDS.map((b) => (
            <button
              key={b.label}
              type="button"
              title={b.label}
              onClick={() => apply(b.value, true)}
              className="aspect-square rounded-xl ring-1 ring-line transition hover:ring-2 hover:ring-gold-400"
              style={{
                background: typeof b.value === "string" ? b.value : `linear-gradient(${b.value.from}, ${b.value.to})`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Medan dinamik ----------
function FieldsTab({ api }: { api: EditorApi }) {
  const used = detectFields(api.canvas);
  return (
    <div className="space-y-5">
      <Heading sub="Teks {{medan}} akan diganti dengan maklumat yang pelanggan isi">Medan dinamik</Heading>
      <div className="space-y-1.5">
        {FIELDS.map((f) => {
          const inUse = used.includes(f.key);
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => api.add(makeField(f.key, api.size.width))}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-left transition hover:border-gold-300 hover:bg-cream/50"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium">{f.label}</span>
                <span className="block truncate font-mono text-[11px] text-gold-700">{`{{${f.key}}}`}</span>
              </span>
              {inUse && (
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Digunakan
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="rounded-xl bg-cream p-3 text-xs leading-relaxed text-muted">
        <p className="font-semibold text-ink">Medan dalam design ini: {used.length}</p>
        <p className="mt-1">
          Anda juga boleh taip <span className="font-mono text-gold-700">{"{{nama_medan}}"}</span> terus dalam mana-mana
          teks. Tekan <b>Pratonton</b> untuk lihat hasil dengan data contoh.
        </p>
      </div>
    </div>
  );
}

// ---------- Lapisan ----------
// Id stabil untuk setiap objek (React key) supaya baris tak "melompat" bila disusun semula.
const layerIds = new WeakMap<FabricObject, number>();
let layerSeq = 0;
const layerId = (o: FabricObject) => {
  let id = layerIds.get(o);
  if (id === undefined) layerIds.set(o, (id = ++layerSeq));
  return id;
};

type LayerDrag = { from: number; startY: number; pointerId: number; active: boolean; gap: number };

function LayersTab({ api }: { api: EditorApi }) {
  const c = api.canvas;
  const objects = [...c.getObjects()].reverse();
  const active = c.getActiveObjects();
  const listRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<LayerDrag | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ from: number; gap: number; dy: number } | null>(null);

  const select = (o: FabricObject) => {
    if (suppressClick.current) return;
    c.setActiveObject(o);
    c.requestRenderAll();
    api.refresh();
  };
  const toggleVisible = (o: FabricObject) => {
    o.set("visible", !o.visible);
    if (!o.visible) c.discardActiveObject();
    c.requestRenderAll();
    api.commit();
  };
  const toggleLock = (o: FabricObject) => {
    applyLock(o, !o.get("locked"));
    c.requestRenderAll();
    api.commit();
  };
  const move = (o: FabricObject, dir: "up" | "down") => {
    if (dir === "up") c.bringObjectForward(o);
    else c.sendObjectBackwards(o);
    c.requestRenderAll();
    api.commit();
  };

  // Indeks senarai (0 = paling depan) -> susun semula di kanvas.
  const reorder = (from: number, gap: number) => {
    const to = gap > from ? gap - 1 : gap;
    if (to === from) return;
    const o = objects[from];
    c.moveObjectTo(o, objects.length - 1 - to);
    c.requestRenderAll();
    api.commit();
  };

  // Jurang (0..n) terdekat dengan kedudukan Y penunjuk.
  const gapAt = (y: number) => {
    const rows = listRef.current?.querySelectorAll<HTMLElement>("[data-layer-row]");
    if (!rows) return 0;
    let gap = rows.length;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        gap = i;
        break;
      }
    }
    return gap;
  };

  const autoScroll = (y: number) => {
    let el: HTMLElement | null = listRef.current?.parentElement ?? null;
    while (el && !(el.scrollHeight > el.clientHeight && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (y < r.top + 32) el.scrollTop -= 12;
    else if (y > r.bottom - 32) el.scrollTop += 12;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLLIElement>, i: number) => {
    if (e.button !== 0 || objects.length < 2) return;
    if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
    dragRef.current = { from: i, startY: e.clientY, pointerId: e.pointerId, active: false, gap: i };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLLIElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.active) {
      if (Math.abs(e.clientY - d.startY) < 5) return;
      d.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    e.preventDefault();
    autoScroll(e.clientY);
    d.gap = gapAt(e.clientY);
    setDrag({ from: d.from, gap: d.gap, dy: e.clientY - d.startY });
  };
  const endDrag = (e: React.PointerEvent<HTMLLIElement>, cancel = false) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (!d.active) return;
    setDrag(null);
    // Elak klik "pilih" yang tercetus selepas lepaskan tetikus.
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    if (!cancel) reorder(d.from, d.gap);
  };

  const showLine = (gap: number) => drag && drag.gap === gap && gap !== drag.from && gap !== drag.from + 1;

  return (
    <div>
      <Heading sub="Seret baris untuk susun. Paling atas = paling depan di kanvas">Lapisan ({objects.length})</Heading>
      {objects.length === 0 ? (
        <p className="rounded-xl bg-cream p-4 text-center text-sm text-muted">Kanvas masih kosong.</p>
      ) : (
        <ul ref={listRef} className={`space-y-1 ${drag ? "cursor-grabbing select-none" : ""}`}>
          {objects.map((o, i) => {
            const isActive = active.includes(o);
            const locked = !!o.get("locked");
            const dragging = drag?.from === i;
            return (
              <li
                key={layerId(o)}
                data-layer-row
                onPointerDown={(e) => onPointerDown(e, i)}
                onPointerMove={onPointerMove}
                onPointerUp={(e) => endDrag(e)}
                onPointerCancel={(e) => endDrag(e, true)}
                style={dragging ? { transform: `translateY(${drag.dy}px)` } : undefined}
                className={`group relative flex touch-none items-center gap-2 rounded-lg border px-1 py-1.5 text-sm ${
                  dragging
                    ? "z-10 border-gold-400 bg-white shadow-lg"
                    : isActive
                      ? "border-gold-400 bg-gold-50"
                      : "border-transparent hover:bg-cream"
                }`}
              >
                {showLine(i) && <span aria-hidden className="pointer-events-none absolute inset-x-1 -top-[3px] h-0.5 rounded bg-gold-500" />}
                {i === objects.length - 1 && showLine(objects.length) && (
                  <span aria-hidden className="pointer-events-none absolute inset-x-1 -bottom-[3px] h-0.5 rounded bg-gold-500" />
                )}
                <GripVertical
                  className={`size-3.5 shrink-0 text-muted/60 ${objects.length > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "opacity-0"}`}
                  aria-hidden
                />
                <LayerThumb obj={o} />
                <button type="button" onClick={() => select(o)} className={`min-w-0 flex-1 truncate text-left ${o.visible ? "" : "text-muted line-through"}`}>
                  {objectLabel(o)}
                </button>
                {parseAnim(o.get("anim")) && (
                  <span title="Ada animasi" className="shrink-0 text-gold-600">
                    <Sparkles className="size-3.5" aria-label="Ada animasi" />
                  </span>
                )}
                <div data-nodrag className={`items-center ${isActive && !drag ? "flex" : "hidden group-hover:flex"}`}>
                  <IconBtn label="Ke depan" onClick={() => move(o, "up")} disabled={i === 0}>
                    <ChevronUp className="size-3.5" />
                  </IconBtn>
                  <IconBtn label="Ke belakang" onClick={() => move(o, "down")} disabled={i === objects.length - 1}>
                    <ChevronDown className="size-3.5" />
                  </IconBtn>
                </div>
                <div data-nodrag className="flex items-center">
                  <IconBtn label={o.visible ? "Sembunyikan" : "Paparkan"} onClick={() => toggleVisible(o)}>
                    {o.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </IconBtn>
                  <IconBtn label={locked ? "Buka kunci" : "Kunci"} onClick={() => toggleLock(o)}>
                    {locked ? <Lock className="size-3.5 text-gold-700" /> : <LockOpen className="size-3.5" />}
                  </IconBtn>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function LayerThumb({ obj }: { obj: FabricObject }) {
  const type = obj.type;
  const fill = typeof obj.fill === "string" && obj.fill !== "transparent" ? obj.fill : undefined;
  const stroke = typeof obj.stroke === "string" ? obj.stroke : undefined;
  if (type === "textbox")
    return <span className="flex size-7 shrink-0 items-center justify-center rounded bg-cream font-serif text-sm">T</span>;
  if (obj instanceof FabricImage)
    return <ImagePlus className="size-7 shrink-0 rounded bg-cream p-1.5 text-muted" />;
  if (type === "group")
    return <Diamond className="size-7 shrink-0 rounded bg-cream p-1.5 text-gold-600" />;
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded bg-cream">
      <span
        className={`size-3.5 ${type === "circle" ? "rounded-full" : "rounded-sm"}`}
        style={{ background: fill ?? "transparent", border: fill ? undefined : `1.5px solid ${stroke ?? "#999"}` }}
      />
    </span>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded p-1 text-muted hover:bg-white hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}
