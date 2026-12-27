"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cache, Canvas, type FabricObject, Textbox } from "fabric";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  Eye,
  Smartphone,
  Maximize,
  Minus,
  Plus,
  Redo2,
  Save,
  Undo2,
} from "lucide-react";
import { CANVAS_SIZES, type CanvasSize, type EditorAsset, type EditorFont } from "./constants";
import { googleFontsUrl, uploadedFontFaces } from "@/lib/font-css";
import { applyLock, buildStarter, detectFields, type StarterId } from "./fabric-utils";
import { saveTemplate } from "@/lib/template-actions";
import { LeftPanel } from "./left-panel";
import { PropertiesPanel } from "./properties-panel";
import { PreviewModal } from "./preview-modal";

const SNAP = 12; // jarak (px design) untuk lekat ke garis tengah

export type EditorApi = {
  canvas: Canvas;
  size: CanvasSize;
  /** Simpan langkah ke sejarah (undo) dan kemas kini UI */
  commit: () => void;
  /** Kemas kini UI sahaja (tanpa sejarah) */
  refresh: () => void;
  add: (obj: FabricObject) => void;
  loadStarter: (id: StarterId) => void;
  changeSize: (s: CanvasSize) => void;
  /** Font aktif dari menu Font */
  fonts: EditorFont[];
  /** Pustaka aset dari menu Aset & Gambar */
  assets: EditorAsset[];
  addAsset: (a: EditorAsset) => void;
};

// Muat semua variasi (biasa, italic, tebal) supaya ukuran huruf tepat sebelum teks diukur
async function loadFonts(fonts: EditorFont[]) {
  const variants = ["400", "italic 400", "700", "italic 700", "600"];
  await Promise.allSettled(fonts.flatMap((f) => variants.map((v) => document.fonts.load(`${v} 40px "${f.family}"`))));
}

function remeasure(canvas: Canvas) {
  cache.clearFontCache();
  canvas.getObjects().forEach((o) => {
    if (o instanceof Textbox) {
      o.initDimensions();
      o.setCoords();
    }
  });
  canvas.requestRenderAll();
}

function relock(canvas: Canvas) {
  canvas.getObjects().forEach((o) => o.get("locked") && applyLock(o, true));
}

export type EditorInitial = {
  id: string;
  name: string;
  categoryId: string | null;
  status: "draft" | "published" | "archived";
  design: { width: number; height: number; sizeId: string; canvas: Record<string, unknown> } | null;
};

const STATUS_LABEL = { draft: "Draf", published: "Diterbitkan", archived: "Diarkib" } as const;

export function Editor({
  initial,
  categories,
  fonts,
  assets: initialAssets,
}: {
  initial: EditorInitial | null;
  categories: { id: string; name: string }[];
  fonts: EditorFont[];
  assets: EditorAsset[];
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const history = useRef<{ stack: string[]; index: number; busy: boolean }>({ stack: [], index: -1, busy: false });

  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [hist, setHist] = useState({ undo: false, redo: false });
  const [, setTick] = useState(0);
  const [size, setSize] = useState<CanvasSize>(CANVAS_SIZES[0]);
  const [name, setName] = useState(initial?.name ?? "Template baru");
  const [templateId, setTemplateId] = useState<string | null>(initial?.id ?? null);
  const [categoryId, setCategoryId] = useState<string | null>(initial?.categoryId ?? null);
  const [saving, setSaving] = useState(false);
  // Simpan nilai awal dalam ref supaya kesan mula kanvas hanya berjalan sekali
  const initialRef = useRef(initial);
  const fontsRef = useRef(fonts);
  const [assets, setAssets] = useState(initialAssets);
  const addAsset = useCallback((a: EditorAsset) => setAssets((list) => [a, ...list]), []);
  const activeFonts = useMemo(() => fonts.filter((f) => f.isActive), [fonts]);
  const fontCss = useMemo(() => googleFontsUrl(fonts), [fonts]);
  const fontFaces = useMemo(() => uploadedFontFaces(fonts), [fonts]);
  const [zoom, setZoom] = useState<number | null>(null); // null = muat skrin
  const [fit, setFit] = useState(0.3);
  const [guides, setGuides] = useState({ v: false, h: false });
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const scale = zoom ?? fit;
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const syncHist = useCallback(() => {
    const h = history.current;
    setHist({ undo: h.index > 0, redo: h.index < h.stack.length - 1 });
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  // ---------- Sejarah (undo / redo) ----------
  const pushHistory = useCallback(() => {
    const c = canvasRef.current;
    const h = history.current;
    if (!c || h.busy) return;
    const json = JSON.stringify(c.toJSON());
    if (h.stack[h.index] === json) return;
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(json);
    if (h.stack.length > 60) h.stack.shift();
    h.index = h.stack.length - 1;
    setDirty(true);
    syncHist();
    refresh();
  }, [refresh, syncHist]);

  const resetHistory = useCallback(() => {
    history.current = { stack: [], index: -1, busy: false };
    pushHistory();
    setDirty(false);
  }, [pushHistory]);

  const restore = useCallback(
    async (index: number) => {
      const c = canvasRef.current;
      const h = history.current;
      if (!c || index < 0 || index >= h.stack.length) return;
      h.busy = true;
      c.discardActiveObject();
      await c.loadFromJSON(h.stack[index]);
      relock(c);
      remeasure(c);
      c.requestRenderAll();
      h.index = index;
      h.busy = false;
      setDirty(true);
      syncHist();
      refresh();
    },
    [refresh, syncHist],
  );

  const undo = useCallback(() => restore(history.current.index - 1), [restore]);
  const redo = useCallback(() => restore(history.current.index + 1), [restore]);

  // ---------- Mula kanvas ----------
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    // Elemen baru setiap kali supaya Strict Mode (mount dua kali) tidak bertembung
    const el = document.createElement("canvas");
    host.appendChild(el);
    const canvas = new Canvas(el, {
      width: CANVAS_SIZES[0].width,
      height: CANVAS_SIZES[0].height,
      enableRetinaScaling: false,
      preserveObjectStacking: true,
      backgroundColor: "#ffffff",
      selectionColor: "rgba(201,162,74,0.12)",
      selectionBorderColor: "#c9a24a",
    });
    canvasRef.current = canvas;

    // Gaya pemegang (handle) objek
    canvas.on("object:added", ({ target }) => {
      target.set({
        borderColor: "#c9a24a",
        cornerColor: "#ffffff",
        cornerStrokeColor: "#c9a24a",
        cornerStyle: "circle",
        transparentCorners: false,
        cornerSize: 14,
        padding: 6,
      });
    });

    const onChange = () => pushHistory();
    canvas.on("object:added", onChange);
    canvas.on("object:removed", onChange);
    canvas.on("object:modified", onChange);
    canvas.on("text:editing:exited", onChange);
    canvas.on("selection:created", refresh);
    canvas.on("selection:updated", refresh);
    canvas.on("selection:cleared", refresh);
    canvas.on("text:changed", refresh);

    // Lekat ke garis tengah kanvas semasa mengalih
    canvas.on("object:moving", ({ target }) => {
      const c = target.getCenterPoint();
      const W = canvas.width;
      const H = canvas.height;
      const v = Math.abs(c.x - W / 2) < SNAP;
      const hz = Math.abs(c.y - H / 2) < SNAP;
      if (v) target.set("left", target.left + (W / 2 - c.x));
      if (hz) target.set("top", target.top + (H / 2 - c.y));
      setGuides((g) => (g.v === v && g.h === hz ? g : { v, h: hz }));
    });
    canvas.on("mouse:up", () => setGuides({ v: false, h: false }));

    // Font yang siap dimuat kemudian: ukur semula teks supaya tidak terpotong
    const onFontsLoaded = () => remeasure(canvas);
    document.fonts.addEventListener("loadingdone", onFontsLoaded);

    (async () => {
      await loadFonts(fontsRef.current);
      if (disposed) return;
      history.current.busy = true;
      const design = initialRef.current?.design;
      let restored = false;
      if (design?.canvas) {
        try {
          const s = CANVAS_SIZES.find((x) => x.id === design.sizeId) ?? CANVAS_SIZES[0];
          canvas.setDimensions({ width: design.width, height: design.height });
          await canvas.loadFromJSON(design.canvas);
          if (disposed) return;
          relock(canvas);
          setSize(s);
          restored = true;
        } catch {
          // JSON rosak: mula dengan template permulaan
        }
      }
      if (!restored) buildStarter(canvas, "songket");
      remeasure(canvas);
      history.current.busy = false;
      resetHistory();
      setCanvas(canvas);
    })();

    return () => {
      disposed = true;
      document.fonts.removeEventListener("loadingdone", onFontsLoaded);
      canvasRef.current = null;
      setCanvas(null);
      canvas.dispose();
      host.replaceChildren();
    };
  }, [pushHistory, refresh, resetHistory]);

  // ---------- Saiz paparan (zoom) ----------
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setFit(Math.max(0.05, Math.min((width - 96) / size.width, (height - 96) / size.height)));
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [size]);

  useEffect(() => {
    if (!canvas) return;
    canvas.setDimensions({ width: `${size.width * scale}px`, height: `${size.height * scale}px` }, { cssOnly: true });
    canvas.calcOffset();
  }, [scale, size, canvas]);

  // ---------- Tindakan ----------
  const add = useCallback((obj: FabricObject) => {
    const c = canvasRef.current;
    if (!c) return;
    if (obj.left === 0 && obj.top === 0) obj.set({ left: c.width / 2, top: c.height / 2 });
    c.add(obj);
    c.setActiveObject(obj);
    c.requestRenderAll();
  }, []);

  const loadStarter = useCallback(
    (id: StarterId) => {
      const c = canvasRef.current;
      if (!c) return;
      if (c.getObjects().length > 0 && !window.confirm("Gantikan design semasa dengan template ini?")) return;
      history.current.busy = true;
      buildStarter(c, id);
      remeasure(c);
      history.current.busy = false;
      pushHistory();
    },
    [pushHistory],
  );

  const changeSize = useCallback(
    (s: CanvasSize) => {
      const c = canvasRef.current;
      if (!c) return;
      c.setDimensions({ width: s.width, height: s.height });
      setSize(s);
      setZoom(null);
      pushHistory();
    },
    [pushHistory],
  );

  // Simpan ke database (jadual templates)
  const save = useCallback(async () => {
    const c = canvasRef.current;
    if (!c || saving) return;
    setSaving(true);
    c.discardActiveObject();
    c.renderAll();
    const thumbnail = c.toDataURL({ format: "jpeg", quality: 0.82, multiplier: 480 / c.width });
    const r = await saveTemplate({
      id: templateId ?? undefined,
      name: name.trim() || "Template baru",
      categoryId,
      design: { version: 1, width: c.width, height: c.height, sizeId: size.id, canvas: c.toJSON() },
      fields: detectFields(c),
      thumbnail,
    });
    setSaving(false);
    if (!r.ok) return flash(`Gagal simpan: ${r.error}`);
    if (!templateId) {
      setTemplateId(r.data.id);
      // Tukar URL tanpa muat semula halaman, supaya refresh membuka template yang sama
      window.history.replaceState(null, "", `/admin/editor?id=${r.data.id}`);
    }
    setDirty(false);
    flash("Template disimpan");
  }, [saving, templateId, name, categoryId, size, flash]);

  // Amaran jika keluar dengan perubahan belum disimpan
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const download = (href: string, file: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = file;
    a.click();
  };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";

  const exportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    download(c.toDataURL({ multiplier: 1, format: "png" }), `${slug}.png`);
    setExportOpen(false);
  };
  const exportJson = () => {
    const c = canvasRef.current;
    if (!c) return;
    const blob = new Blob([JSON.stringify({ name, size: { width: size.width, height: size.height }, design: c.toJSON() }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    download(url, `${slug}.json`);
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  // ---------- Pintasan papan kekunci ----------
  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      const c = canvasRef.current;
      if (!c) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const active = c.getActiveObject();
      if (active instanceof Textbox && active.isEditing) return;
      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      } else if (mod && e.key.toLowerCase() === "d" && active) {
        e.preventDefault();
        const copy = await active.clone();
        copy.set({ left: active.left + 40, top: active.top + 40 });
        c.add(copy);
        c.setActiveObject(copy);
        c.requestRenderAll();
      } else if ((e.key === "Delete" || e.key === "Backspace") && active) {
        e.preventDefault();
        c.getActiveObjects().forEach((o) => c.remove(o));
        c.discardActiveObject();
        c.requestRenderAll();
      } else if (active && e.key.startsWith("Arrow") && !active.get("locked")) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowLeft") active.set("left", active.left - step);
        if (e.key === "ArrowRight") active.set("left", active.left + step);
        if (e.key === "ArrowUp") active.set("top", active.top - step);
        if (e.key === "ArrowDown") active.set("top", active.top + step);
        active.setCoords();
        c.requestRenderAll();
        c.fire("object:modified", { target: active });
      } else if (e.key === "Escape") {
        c.discardActiveObject();
        c.requestRenderAll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, save]);

  const api = useMemo<EditorApi | null>(
    () =>
      canvas
        ? { canvas, size, commit: pushHistory, refresh, add, loadStarter, changeSize, fonts: activeFonts, assets, addAsset }
        : null,
    [canvas, size, pushHistory, refresh, add, loadStarter, changeSize, activeFonts, assets, addAsset],
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#efebe4] text-ink">
      {/* Google Fonts untuk kanvas */}
      {fontCss && <link rel="stylesheet" href={fontCss} precedence="default" />}
      {fontFaces && <style>{fontFaces}</style>}

      {/* Bar atas */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 bg-ink px-3 text-white">
        <Link href="/admin/template" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-white/70 hover:bg-white/10 hover:text-white" title="Kembali ke senarai template">
          <ArrowLeft className="size-4" />
          <Image src="/kotakia-logo.png" alt="Kotakia" width={24} height={24} />
        </Link>
        <div className="h-6 w-px bg-white/10" />
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setDirty(true);
          }}
          className="w-56 rounded-lg bg-transparent px-2 py-1.5 text-sm font-medium outline-none hover:bg-white/5 focus:bg-white/10"
          aria-label="Nama template"
        />
        <select
          value={categoryId ?? ""}
          onChange={(e) => {
            setCategoryId(e.target.value || null);
            setDirty(true);
          }}
          className="hidden rounded-lg bg-white/5 px-2 py-1.5 text-xs text-white/80 outline-none hover:bg-white/10 lg:block [&>option]:text-ink"
          aria-label="Kategori"
        >
          <option value="">Tiada kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {initial && (
          <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70 lg:inline">
            {STATUS_LABEL[initial.status]}
          </span>
        )}
        <span className="hidden items-center gap-1.5 text-xs text-white/50 md:flex">
          {!templateId ? (
            <>
              <span className="size-1.5 rounded-full bg-amber-400" /> Template baru · belum disimpan
            </>
          ) : dirty ? (
            <>
              <span className="size-1.5 rounded-full bg-amber-400" /> Belum disimpan
            </>
          ) : (
            <>
              <Check className="size-3.5 text-emerald-400" /> Disimpan
            </>
          )}
        </span>

        <div className="ml-auto flex items-center gap-1">
          <TopBtn label="Undo (⌘Z)" onClick={undo} disabled={!hist.undo}>
            <Undo2 className="size-4" />
          </TopBtn>
          <TopBtn label="Redo (⇧⌘Z)" onClick={redo} disabled={!hist.redo}>
            <Redo2 className="size-4" />
          </TopBtn>
          <div className="mx-2 h-6 w-px bg-white/10" />
          <TopBtn label="Zum keluar" onClick={() => setZoom(Math.max(0.05, +(scale - 0.05).toFixed(2)))}>
            <Minus className="size-4" />
          </TopBtn>
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="w-14 rounded-lg py-1.5 text-center text-xs tabular-nums text-white/80 hover:bg-white/10"
            title="Muat ke skrin"
          >
            {Math.round(scale * 100)}%
          </button>
          <TopBtn label="Zum masuk" onClick={() => setZoom(Math.min(2, +(scale + 0.05).toFixed(2)))}>
            <Plus className="size-4" />
          </TopBtn>
          <TopBtn label="Muat ke skrin" onClick={() => setZoom(null)}>
            <Maximize className="size-4" />
          </TopBtn>
          <div className="mx-2 h-6 w-px bg-white/10" />

          <button
            type="button"
            onClick={() => setPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white"
          >
            <Eye className="size-4" /> Pratonton
          </button>
          {templateId && (
            <a
              href={`/admin/pratonton/${templateId}`}
              target="_blank"
              rel="noopener"
              title={dirty ? "Simpan dahulu untuk lihat perubahan terkini" : "Lihat design dalam app kad tetamu"}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white"
            >
              <Smartphone className="size-4" /> App
            </a>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white"
            >
              <Download className="size-4" /> Eksport <ChevronDown className="size-3.5" />
            </button>
            {exportOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 text-sm text-ink shadow-xl">
                <button type="button" onClick={exportPng} className="block w-full px-4 py-2.5 text-left hover:bg-cream">
                  <span className="font-medium">Gambar PNG</span>
                  <span className="block text-xs text-muted">
                    {size.width} × {size.height} px
                  </span>
                </button>
                <button type="button" onClick={exportJson} className="block w-full px-4 py-2.5 text-left hover:bg-cream">
                  <span className="font-medium">Fail JSON design</span>
                  <span className="block text-xs text-muted">Untuk disimpan sebagai template</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="ml-1 inline-flex disabled:opacity-70 items-center gap-1.5 rounded-lg bg-gold-400 px-4 py-1.5 text-sm font-semibold text-ink hover:bg-gold-300"
          >
            <Save className="size-4" /> {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Fungsi dalam `api` membaca ref hanya bila dipanggil dari event handler, bukan semasa render */}
        {/* eslint-disable-next-line react-hooks/refs */}
        {api ? <LeftPanel api={api} /> : <aside className="w-[340px] shrink-0 border-r border-line bg-white" />}

        {/* Ruang kerja kanvas */}
        <main
          ref={stageRef}
          className="relative min-w-0 flex-1 overflow-auto"
          onMouseDown={(e) => {
            // Klik di luar kanvas = nyahpilih
            if (e.target === e.currentTarget && canvas) {
              canvas.discardActiveObject();
              canvas.requestRenderAll();
            }
            setExportOpen(false);
          }}
        >
          <div className="flex min-h-full min-w-full items-center justify-center p-12" style={{ width: "max-content" }}>
            <div className="relative shadow-[0_10px_40px_rgba(28,25,20,0.18)]" style={{ width: size.width * scale, height: size.height * scale }}>
              <div ref={hostRef} />
              {guides.v && <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-pink-500" />}
              {guides.h && <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-pink-500" />}
              {!canvas && (
                <div className="absolute inset-0 flex items-center justify-center bg-white text-sm text-muted">
                  Memuatkan editor...
                </div>
              )}
            </div>
          </div>
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-3 py-1 text-[11px] text-muted backdrop-blur">
            {size.label} · {size.width} × {size.height}px · Klik dua kali pada teks untuk edit
          </p>
        </main>

        {/* eslint-disable-next-line react-hooks/refs */}
        {api ? <PropertiesPanel api={api} /> : <aside className="w-72 shrink-0 border-l border-line bg-white" />}
      </div>

      {preview && canvas && <PreviewModal canvas={canvas} size={size} onClose={() => setPreview(false)} />}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function TopBtn({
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
      className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
