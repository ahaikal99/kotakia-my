import { cache, type FabricImage, type FabricObject, Group, StaticCanvas, Textbox } from "fabric";
import { FIELD_RE } from "@/components/editor/constants";
import "@/components/editor/fabric-utils"; // daftar customProperties
import { parseAnim, type ObjAnim } from "@/lib/card-animation";
import { parseButton, type ButtonAction } from "@/lib/card-button";
import { isButton, layoutButton } from "@/components/editor/button";
import { isGifImage } from "@/components/editor/gif";
import { parseSlot, type SlotKind } from "@/lib/card-slots";

/** Kawasan kandungan (galeri / video / ucapan) dalam % kanvas, diganti dengan HTML di app kad */
export type CardSlot = { kind: SlotKind; x: number; y: number; w: number; h: number; anim: ObjAnim | null };

/** Kawasan butang yang boleh ditekan (% kanvas) */
export type CardHotspot = { x: number; y: number; w: number; h: number; action: ButtonAction; url?: string; label: string };

export type CardLayer = {
  url: string;
  /** Kedudukan & saiz dalam % kanvas */
  x: number;
  y: number;
  w: number;
  h: number;
  anim: ObjAnim | null;
  /** Bilangan huruf (untuk kesan menaip) */
  chars: number;
  /** Saiz dalam piksel design (untuk jarak gerakan) */
  pw: number;
  ph: number;
  /** GIF bergerak: dipaparkan sebagai <img> asal (x/y/w/h = kotak tanpa putaran) */
  gif?: CardGif;
};

export type CardGif = {
  rot: number;
  flipX: boolean;
  flipY: boolean;
  opacity: number;
  /** Kedudukan & saiz gambar penuh dalam % kotak (untuk crop) */
  ix: number;
  iy: number;
  iw: number;
  ih: number;
};

const toBlobUrl = (el: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<string | null>((resolve) => el.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null), type, q));

async function load(json: object, W: number, H: number, values: Record<string, string>, keepMissing: boolean) {
  const el = document.createElement("canvas");
  const sc = new StaticCanvas(el, { width: W, height: H, enableRetinaScaling: false });
  await sc.loadFromJSON(json);
  cache.clearFontCache();
  const fill = (t: Textbox) => {
    t.set("text", t.text.replace(FIELD_RE, (_, k: string) => values[k] ?? (keepMissing ? `{{${k}}}` : "")));
    t.initDimensions();
    t.setCoords();
  };
  // Kawasan kandungan tidak dilukis: dikeluarkan dari kanvas, kedudukannya dipulangkan
  const slots: CardSlot[] = [];
  for (const o of [...sc.getObjects()]) {
    const kind = parseSlot(o.get("slot"));
    if (!kind) continue;
    if (o.visible !== false) {
      const r = o.getBoundingRect();
      slots.push({ kind, x: (r.left / W) * 100, y: (r.top / H) * 100, w: (r.width / W) * 100, h: (r.height / H) * 100, anim: parseAnim(o.get("anim")) });
    }
    sc.remove(o);
  }
  sc.getObjects().forEach((o) => {
    if (o instanceof Textbox) fill(o);
    else if (o instanceof Group) {
      o.getObjects().forEach((c) => c instanceof Textbox && fill(c));
      if (isButton(o)) layoutButton(o); // teks butang mungkin berubah panjang
    }
  });
  return { sc, slots };
}

// GIF: kotak tanpa putaran berpusat pada objek; putaran, flip & crop dibuat dengan CSS
function gifLayer(o: FabricImage, W: number, H: number, anim: ObjAnim | null): CardLayer | null {
  const el = o.getElement() as HTMLImageElement;
  const nw = el.naturalWidth || el.width, nh = el.naturalHeight || el.height;
  const w = o.getScaledWidth(), h = o.getScaledHeight();
  if (!nw || !nh || w <= 0 || h <= 0 || !o.width || !o.height) return null;
  const c = o.getCenterPoint();
  return {
    url: o.getSrc(),
    x: ((c.x - w / 2) / W) * 100,
    y: ((c.y - h / 2) / H) * 100,
    w: (w / W) * 100,
    h: (h / H) * 100,
    anim,
    chars: 1,
    pw: w,
    ph: h,
    gif: {
      rot: o.angle ?? 0,
      flipX: !!o.flipX,
      flipY: !!o.flipY,
      opacity: o.opacity ?? 1,
      ix: (-Math.max(0, o.cropX ?? 0) / o.width) * 100,
      iy: (-Math.max(0, o.cropY ?? 0) / o.height) * 100,
      iw: (nw / o.width) * 100,
      ih: (nh / o.height) * 100,
    },
  };
}

// Render design kepada lapisan untuk animasi:
// - lapisan pertama: latar + objek statik sebelum objek beranimasi pertama (JPEG penuh)
// - setiap objek beranimasi: satu lapisan PNG telus, dipotong ikut kotaknya
// - objek statik berturutan selepas itu digabung dalam satu lapisan (kekalkan susunan z)
// - GIF bergerak: lapisan <img> asal supaya pelayar memainkan animasinya
export async function renderCardLayers(json: object, W: number, H: number, values: Record<string, string>, keepMissing: boolean) {
  const { sc, slots } = await load(json, W, H, values, keepMissing);
  const objs = sc.getObjects();
  const bg = { color: sc.backgroundColor, image: sc.backgroundImage };

  const hotspots: CardHotspot[] = [];
  for (const o of objs) {
    const meta = o.visible === false ? null : parseButton(o.get("btn"));
    if (!meta || meta.action === "none" || (meta.action === "url" && !meta.url)) continue;
    const r = o.getBoundingRect();
    const label = o instanceof Group ? (o.getObjects().find((c) => c instanceof Textbox) as Textbox | undefined)?.text ?? "" : "";
    hotspots.push({ x: (r.left / W) * 100, y: (r.top / H) * 100, w: (r.width / W) * 100, h: (r.height / H) * 100, action: meta.action, url: meta.url, label });
  }

  sc.renderAll();
  const full = await toBlobUrl(sc.getElement(), "image/jpeg", 0.92);

  // Objek beranimasi & GIF bergerak masing-masing satu lapisan; objek statik berturutan digabung
  type Run = { objs: FabricObject[]; anim: ObjAnim | null; gif?: boolean };
  const runs: Run[] = [{ objs: [], anim: null }];
  for (const o of objs) {
    const anim = o.visible === false ? null : parseAnim(o.get("anim"));
    const gif = o.visible !== false && isGifImage(o);
    const last = runs[runs.length - 1];
    if (!anim && !gif && !last.anim && !last.gif) last.objs.push(o);
    else runs.push({ objs: [o], anim, gif });
  }

  const PAD = 28; // ruang untuk bayang & lebar garisan
  const layers: CardLayer[] = [];
  const crop = document.createElement("canvas");
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    const first = i === 0;
    if (!first && run.objs.length === 0) continue;
    if (run.gif) {
      const layer = gifLayer(run.objs[0] as FabricImage, W, H, run.anim);
      if (layer) layers.push(layer);
      continue;
    }
    const show = new Set(run.objs);
    objs.forEach((o) => (o.visible = show.has(o)));
    sc.backgroundColor = first ? bg.color : "";
    sc.backgroundImage = first ? bg.image : undefined;
    sc.renderAll();

    if (first) {
      const url = await toBlobUrl(sc.getElement(), "image/jpeg", 0.92);
      if (url) layers.push({ url, x: 0, y: 0, w: 100, h: 100, anim: null, chars: 0, pw: W, ph: H });
      continue;
    }
    // Kotak gabungan objek dalam lapisan ini
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const o of run.objs) {
      const r = o.getBoundingRect();
      x1 = Math.min(x1, r.left);
      y1 = Math.min(y1, r.top);
      x2 = Math.max(x2, r.left + r.width);
      y2 = Math.max(y2, r.top + r.height);
    }
    x1 = Math.max(0, Math.floor(x1 - PAD));
    y1 = Math.max(0, Math.floor(y1 - PAD));
    x2 = Math.min(W, Math.ceil(x2 + PAD));
    y2 = Math.min(H, Math.ceil(y2 + PAD));
    const w = x2 - x1, h = y2 - y1;
    if (w <= 0 || h <= 0) continue;
    crop.width = w;
    crop.height = h;
    const ctx = crop.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sc.getElement(), x1, y1, w, h, 0, 0, w, h);
    const url = await toBlobUrl(crop, "image/png");
    if (!url) continue;
    const t = run.objs[0];
    layers.push({
      url,
      x: (x1 / W) * 100,
      y: (y1 / H) * 100,
      w: (w / W) * 100,
      h: (h / H) * 100,
      anim: run.anim,
      chars: t instanceof Textbox ? Math.max(1, Math.min(120, t.text.replace(/\s+/g, " ").length)) : 1,
      pw: w,
      ph: h,
    });
  }
  await sc.dispose();
  return { full, layers, hotspots, slots };
}

// Gambar pratonton halaman utama dengan nilai contoh (cth: galeri template di landing page)
export async function renderCardPreview(json: object, W: number, H: number, values: Record<string, string>, outWidth = 540) {
  const { sc } = await load(json, W, H, values, false);
  sc.renderAll();
  const el = sc.toCanvasElement(Math.min(1, outWidth / W));
  const url = await toBlobUrl(el, "image/jpeg", 0.86);
  await sc.dispose();
  return url;
}
