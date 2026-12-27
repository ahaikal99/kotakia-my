import {
  cache,
  Canvas,
  Circle,
  FabricImage,
  FabricObject,
  Gradient,
  Group,
  Line,
  Path,
  Polygon,
  Rect,
  StaticCanvas,
  Textbox,
  Triangle,
} from "fabric";
import { FIELD_RE, FIELDS } from "./constants";
import { relativeSrc } from "@/lib/file-src";

// Sifat tambahan yang disimpan bersama JSON design
FabricObject.customProperties = ["name", "locked", "anim", "btn", "slot"];

// Simpan alamat gambar sebagai relatif (Fabric guna element.src yang sentiasa penuh,
// cth http://localhost:3000/api/files/...), supaya design boleh dipindah antara domain.
{
  const proto = FabricImage.prototype as unknown as { toObject: (props?: unknown[]) => Record<string, unknown>; __relSrc?: boolean };
  if (!proto.__relSrc) {
    proto.__relSrc = true;
    const orig = proto.toObject;
    proto.toObject = function (this: unknown, props?: unknown[]) {
      const o = orig.call(this, props);
      if (typeof o.src === "string") o.src = relativeSrc(o.src, typeof location === "undefined" ? undefined : location.origin);
      return o;
    };
  }
}

export type AnyCanvas = Canvas | StaticCanvas;

const GOLD = "#c9a24a";
const INK = "#1c1914";

// ---------- Teks ----------
export type TextKind = "heading" | "subheading" | "body" | "script";

const TEXT_STYLES: Record<TextKind, { text: string; size: number; font: string; weight?: string; spacing?: number }> = {
  heading: { text: "Tajuk Utama", size: 110, font: "Cormorant Garamond", weight: "700" },
  subheading: { text: "SUB TAJUK", size: 40, font: "Montserrat", weight: "600", spacing: 300 },
  body: { text: "Tulis teks anda di sini. Klik dua kali untuk edit.", size: 36, font: "Poppins" },
  script: { text: "Walimatulurus", size: 150, font: "Great Vibes" },
};

export function makeText(kind: TextKind, W: number) {
  const s = TEXT_STYLES[kind];
  return new Textbox(s.text, {
    width: W * 0.8,
    fontSize: s.size,
    fontFamily: s.font,
    fontWeight: s.weight ?? "400",
    charSpacing: s.spacing ?? 0,
    textAlign: "center",
    fill: INK,
    lineHeight: 1.2,
  });
}

export function makeField(key: string, W: number) {
  const label = FIELDS.find((f) => f.key === key)?.label ?? key;
  const t = new Textbox(`{{${key}}}`, {
    width: W * 0.8,
    fontSize: 64,
    fontFamily: "Cormorant Garamond",
    fontWeight: "600",
    textAlign: "center",
    fill: INK,
  });
  t.set("name", label);
  return t;
}

// ---------- Bentuk & hiasan ----------
export type ShapeKind =
  | "rect" | "rounded" | "circle" | "triangle" | "line" | "star" | "diamond" | "frame" | "arch" | "divider";

function starPoints(spikes: number, outer: number, inner: number) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

export function makeShape(kind: ShapeKind, color = GOLD): FabricObject {
  switch (kind) {
    case "rect":
      return new Rect({ width: 400, height: 300, fill: color });
    case "rounded":
      return new Rect({ width: 400, height: 300, rx: 48, ry: 48, fill: color });
    case "circle":
      return new Circle({ radius: 180, fill: color });
    case "triangle":
      return new Triangle({ width: 360, height: 320, fill: color });
    case "line":
      return new Line([0, 0, 600, 0], { stroke: color, strokeWidth: 6 });
    case "star": {
      const star = new Polygon(starPoints(5, 180, 75), { fill: color });
      star.set("name", "Bintang");
      return star;
    }
    case "diamond": {
      const d = new Polygon(
        [{ x: 0, y: -160 }, { x: 160, y: 0 }, { x: 0, y: 160 }, { x: -160, y: 0 }],
        { fill: color },
      );
      d.set("name", "Berlian");
      return d;
    }
    case "frame":
      return new Rect({ width: 700, height: 900, fill: "transparent", stroke: color, strokeWidth: 8 });
    case "arch":
      return new Path("M 0 600 L 0 250 A 250 250 0 0 1 500 250 L 500 600 Z", {
        fill: "transparent",
        stroke: color,
        strokeWidth: 8,
      });
    case "divider": {
      const g = new Group([
        new Line([-300, 0, -40, 0], { stroke: color, strokeWidth: 4 }),
        new Polygon([{ x: 0, y: -22 }, { x: 22, y: 0 }, { x: 0, y: 22 }, { x: -22, y: 0 }], { fill: color }),
        new Line([40, 0, 300, 0], { stroke: color, strokeWidth: 4 }),
      ]);
      g.set("name", "Pembahagi");
      return g;
    }
  }
}

// ---------- Gambar ----------
export async function makeImage(url: string, W: number) {
  const img = await FabricImage.fromURL(url);
  img.scaleToWidth(W * 0.6);
  return img;
}

// ---------- Latar ----------
export function setBackground(canvas: AnyCanvas, value: string | { from: string; to: string }) {
  if (typeof value === "string") {
    canvas.backgroundColor = value;
  } else {
    canvas.backgroundColor = new Gradient({
      type: "linear",
      coords: { x1: 0, y1: 0, x2: 0, y2: canvas.height },
      colorStops: [
        { offset: 0, color: value.from },
        { offset: 1, color: value.to },
      ],
    });
  }
  canvas.requestRenderAll();
}

// ---------- Kunci ----------
export function applyLock(obj: FabricObject, locked: boolean) {
  obj.set({
    locked,
    lockMovementX: locked,
    lockMovementY: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockRotation: locked,
    hasControls: !locked,
  });
  if (obj instanceof Textbox) obj.editable = !locked;
}

// ---------- Label lapisan ----------
export function objectLabel(obj: FabricObject): string {
  const name = obj.get("name") as string | undefined;
  if (name) return name;
  if (obj instanceof Textbox) return obj.text.replace(/\s+/g, " ").slice(0, 28) || "Teks";
  if (obj instanceof FabricImage) return "Gambar";
  const map: Record<string, string> = {
    rect: "Segi empat", circle: "Bulatan", triangle: "Segi tiga", line: "Garisan",
    polygon: "Poligon", path: "Bentuk", group: "Kumpulan",
  };
  return map[obj.type] ?? obj.type;
}

// Cari semua {{medan}} yang digunakan dalam design
export function detectFields(canvas: AnyCanvas) {
  const keys = new Set<string>();
  canvas.getObjects().forEach((o) => {
    if (o instanceof Textbox) for (const m of o.text.matchAll(FIELD_RE)) keys.add(m[1]);
  });
  return [...keys];
}

// ---------- Template permulaan ----------
export type StarterId = "blank" | "songket" | "aqiqah" | "korporat";

export const STARTERS: { id: StarterId; name: string; desc: string; preview: string }[] = [
  { id: "blank", name: "Kosong", desc: "Mula dari kanvas kosong", preview: "bg-white" },
  { id: "songket", name: "Songket Emas", desc: "Perkahwinan · klasik", preview: "bg-gradient-to-b from-[#fbf7ee] to-[#e8d4a6]" },
  { id: "aqiqah", name: "Aqiqah Pastel", desc: "Aqiqah · lembut", preview: "bg-gradient-to-b from-[#fff1f5] to-[#fbcfe0]" },
  { id: "korporat", name: "Malam Korporat", desc: "Korporat · moden", preview: "bg-gradient-to-b from-[#2a251e] to-[#0e0c0a]" },
];

type Spec = { obj: FabricObject; x: number; y: number; locked?: boolean };

export function place(canvas: AnyCanvas, specs: Spec[]) {
  for (const s of specs) {
    s.obj.set({ left: s.x, top: s.y });
    if (s.locked) applyLock(s.obj, true);
    canvas.add(s.obj);
  }
}

export function text(
  value: string,
  W: number,
  opts: Partial<{ size: number; font: string; weight: string; fill: string; spacing: number; width: number; style: "italic" | "normal"; name: string }>,
) {
  const t = new Textbox(value, {
    width: opts.width ?? W * 0.8,
    fontSize: opts.size ?? 40,
    fontFamily: opts.font ?? "Cormorant Garamond",
    fontWeight: opts.weight ?? "400",
    fontStyle: opts.style ?? "normal",
    fill: opts.fill ?? INK,
    charSpacing: opts.spacing ?? 0,
    textAlign: "center",
    lineHeight: 1.25,
  });
  if (opts.name) t.set("name", opts.name);
  return t;
}

export function buildStarter(canvas: AnyCanvas, id: StarterId) {
  const W = canvas.width;
  const H = canvas.height;
  canvas.clear();
  const cx = W / 2;

  if (id === "blank") {
    setBackground(canvas, "#ffffff");
    return;
  }

  if (id === "songket") {
    setBackground(canvas, { from: "#fbf7ee", to: "#efe0bd" });
    const frame = new Rect({ width: W - 90, height: H - 90, fill: "transparent", stroke: GOLD, strokeWidth: 6, name: "Bingkai luar" });
    const inner = new Rect({ width: W - 130, height: H - 130, fill: "transparent", stroke: GOLD, strokeWidth: 2, name: "Bingkai dalam" });
    const top = makeShape("diamond", GOLD);
    top.set({ scaleX: 0.35, scaleY: 0.35, name: "Hiasan atas" });
    const div1 = makeShape("divider", GOLD);
    const div2 = makeShape("divider", GOLD);
    place(canvas, [
      { obj: frame, x: cx, y: H / 2, locked: true },
      { obj: inner, x: cx, y: H / 2, locked: true },
      { obj: top, x: cx, y: H * 0.1 },
      { obj: text("بسم الله الرحمن الرحيم", W, { size: 54, font: "Amiri", fill: "#8a6220", name: "Bismillah" }), x: cx, y: H * 0.17 },
      { obj: text("WALIMATULURUS", W, { size: 40, font: "Montserrat", weight: "600", spacing: 500, fill: "#8a6220" }), x: cx, y: H * 0.24 },
      { obj: text("{{nama_pengantin_lelaki}}", W, { size: 96, font: "Great Vibes", width: W * 0.9, name: "Nama pengantin lelaki" }), x: cx, y: H * 0.34 },
      { obj: text("&", W, { size: 90, font: "Cormorant Garamond", style: "italic", fill: GOLD }), x: cx, y: H * 0.41 },
      { obj: text("{{nama_pengantin_perempuan}}", W, { size: 96, font: "Great Vibes", width: W * 0.9, name: "Nama pengantin perempuan" }), x: cx, y: H * 0.48 },
      { obj: div1, x: cx, y: H * 0.56 },
      { obj: text("Dengan segala hormatnya kami menjemput Dato' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan anakanda kami", W, { size: 36, font: "Lora", style: "italic", width: W * 0.72 }), x: cx, y: H * 0.62 },
      { obj: text("{{tarikh_majlis}}", W, { size: 56, weight: "700", name: "Tarikh majlis" }), x: cx, y: H * 0.71 },
      { obj: text("{{masa_majlis}}", W, { size: 38, font: "Montserrat", fill: "#6b4c1c", name: "Masa majlis" }), x: cx, y: H * 0.75 },
      { obj: div2, x: cx, y: H * 0.8 },
      { obj: text("{{lokasi_majlis}}", W, { size: 42, font: "Cormorant Garamond", weight: "600", width: W * 0.7, name: "Lokasi majlis" }), x: cx, y: H * 0.86 },
    ]);
  }

  if (id === "aqiqah") {
    setBackground(canvas, { from: "#fff1f5", to: "#fbcfe0" });
    const c1 = new Circle({ radius: W * 0.35, fill: "#ffffff", opacity: 0.45, name: "Bulatan hiasan" });
    const c2 = new Circle({ radius: W * 0.22, fill: "#f9a8d4", opacity: 0.35, name: "Bulatan hiasan" });
    const c3 = new Circle({ radius: W * 0.28, fill: "#ffffff", opacity: 0.4, name: "Bulatan hiasan" });
    const arch = makeShape("arch", "#be185d");
    arch.set({ scaleX: (W * 0.7) / 500, scaleY: (W * 0.7) / 500, name: "Bingkai gerbang", strokeWidth: 4 });
    place(canvas, [
      { obj: c1, x: W * 0.1, y: H * 0.08, locked: true },
      { obj: c2, x: W * 0.95, y: H * 0.35, locked: true },
      { obj: c3, x: W * 0.15, y: H * 0.95, locked: true },
      { obj: arch, x: cx, y: H * 0.47 },
      { obj: text("MAJLIS", W, { size: 40, font: "Montserrat", weight: "600", spacing: 600, fill: "#be185d" }), x: cx, y: H * 0.3 },
      { obj: text("Aqiqah", W, { size: 170, font: "Parisienne", fill: "#831843" }), x: cx, y: H * 0.37 },
      { obj: text("{{nama_anak}}", W, { size: 72, font: "Playfair Display", weight: "700", fill: "#831843", width: W * 0.6, name: "Nama anak" }), x: cx, y: H * 0.47 },
      { obj: text("Putera / puteri kepada", W, { size: 32, font: "Poppins", fill: "#9d174d" }), x: cx, y: H * 0.54 },
      { obj: text("{{nama_ibu_bapa}}", W, { size: 40, font: "Playfair Display", style: "italic", fill: "#831843", width: W * 0.6, name: "Nama ibu bapa" }), x: cx, y: H * 0.58 },
      { obj: text("{{tarikh_majlis}}", W, { size: 48, font: "Poppins", weight: "600", fill: "#831843", name: "Tarikh majlis" }), x: cx, y: H * 0.72 },
      { obj: text("{{masa_majlis}}", W, { size: 34, font: "Poppins", fill: "#9d174d", name: "Masa majlis" }), x: cx, y: H * 0.76 },
      { obj: text("{{lokasi_majlis}}", W, { size: 38, font: "Poppins", fill: "#831843", width: W * 0.7, name: "Lokasi majlis" }), x: cx, y: H * 0.82 },
    ]);
  }

  if (id === "korporat") {
    setBackground(canvas, { from: "#2a251e", to: "#0e0c0a" });
    const band = new Rect({ width: W, height: 8, fill: GOLD, name: "Jalur emas" });
    const band2 = new Rect({ width: W, height: 8, fill: GOLD, name: "Jalur emas" });
    const diamond = makeShape("diamond", "transparent");
    diamond.set({ stroke: GOLD, strokeWidth: 6, scaleX: 0.7, scaleY: 0.7, name: "Hiasan" });
    place(canvas, [
      { obj: band, x: cx, y: 60, locked: true },
      { obj: band2, x: cx, y: H - 60, locked: true },
      { obj: diamond, x: cx, y: H * 0.2 },
      { obj: text("JEMPUTAN", W, { size: 42, font: "Montserrat", weight: "300", spacing: 800, fill: GOLD }), x: cx, y: H * 0.33 },
      { obj: text("{{nama_majlis}}", W, { size: 80, font: "Playfair Display", weight: "700", fill: "#ffffff", width: W * 0.85, name: "Nama majlis" }), x: cx, y: H * 0.43 },
      { obj: text("{{tarikh_majlis}}", W, { size: 48, font: "Montserrat", weight: "600", fill: GOLD, name: "Tarikh majlis" }), x: cx, y: H * 0.6 },
      { obj: text("{{masa_majlis}}", W, { size: 36, font: "Montserrat", fill: "#d6d3d1", name: "Masa majlis" }), x: cx, y: H * 0.64 },
      { obj: text("{{lokasi_majlis}}", W, { size: 40, font: "Montserrat", fill: "#ffffff", width: W * 0.7, name: "Lokasi majlis" }), x: cx, y: H * 0.72 },
      { obj: text("Pakaian: Formal / Batik", W, { size: 32, font: "Montserrat", fill: "#a8a29e", spacing: 200 }), x: cx, y: H * 0.85 },
    ]);
  }
  canvas.requestRenderAll();
}

// Gantikan {{medan}} dengan nilai contoh dan jana gambar pratonton
export async function renderPreview(json: object, W: number, H: number, values: Record<string, string>) {
  const el = document.createElement("canvas");
  const sc = new StaticCanvas(el, { width: W, height: H, enableRetinaScaling: false });
  await sc.loadFromJSON(json);
  cache.clearFontCache();
  sc.getObjects().forEach((o) => {
    if (o instanceof Textbox) {
      o.set("text", o.text.replace(FIELD_RE, (_, k: string) => values[k] ?? `{{${k}}}`));
      o.initDimensions();
    }
  });
  sc.renderAll();
  const url = sc.toDataURL({ multiplier: Math.min(1, 900 / H), format: "png" });
  await sc.dispose();
  return url;
}
