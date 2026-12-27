import { type FabricObject, Group, Rect, Textbox } from "fabric";
import { parseButton, type ButtonMeta, type ButtonStyle } from "@/lib/card-button";

const GOLD = "#c9a24a";

// Campur warna hex dengan putih (untuk gaya "Lembut")
function tint(hex: string, amount: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#f3e8cc";
  const n = parseInt(m[1], 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, "0")).join("")}`;
}
function shade(hex: string, amount: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#6b4c1c";
  const n = parseInt(m[1], 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c * (1 - amount)).toString(16).padStart(2, "0")).join("")}`;
}

export function isButton(o: FabricObject | null | undefined): o is Group {
  return !!o && o instanceof Group && !!parseButton(o.get("btn"));
}

export function buttonParts(g: Group) {
  const [rect, label] = g.getObjects() as [Rect, Textbox];
  return { rect, label };
}

// Warna ikut gaya, berdasarkan warna utama (accent)
export function styleColors(style: ButtonStyle, accent: string) {
  switch (style) {
    case "outline":
      return { fill: "transparent", stroke: accent, strokeWidth: 4, text: accent };
    case "soft":
      return { fill: tint(accent, 0.78), stroke: "transparent", strokeWidth: 0, text: shade(accent, 0.45) };
    default:
      return { fill: accent, stroke: "transparent", strokeWidth: 0, text: "#ffffff" };
  }
}

// Saiz semula kotak butang mengikut teks, kekalkan kedudukan tengah
export function layoutButton(g: Group) {
  const meta = parseButton(g.get("btn"))!;
  const { rect, label } = buttonParts(g);
  const center = g.getCenterPoint();
  label.set({ width: 4000 });
  label.initDimensions();
  const tw = Math.ceil(label.calcTextWidth()) + 6;
  label.set({ width: tw, left: 0, top: 0, originX: "center", originY: "center" });
  label.initDimensions();
  const w = tw + meta.padX * 2;
  const h = label.height + meta.padY * 2;
  const radius = meta.style === "pill" ? h / 2 : Math.min(rect.rx ?? 18, h / 2);
  rect.set({ width: w, height: h, rx: radius, ry: radius, left: 0, top: 0, originX: "center", originY: "center" });
  g.triggerLayout();
  g.setPositionByOrigin(center, "center", "center");
  g.setCoords();
  g.set("dirty", true);
}

export function makeButton(style: ButtonStyle, opts: Partial<{ text: string; accent: string; font: string; size: number }> = {}) {
  const accent = opts.accent ?? GOLD;
  const c = styleColors(style, accent);
  const rect = new Rect({ width: 400, height: 120, rx: style === "pill" ? 60 : 18, ry: style === "pill" ? 60 : 18, fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth, originX: "center", originY: "center", left: 0, top: 0 });
  const label = new Textbox(opts.text ?? "Buka Kad", {
    width: 400,
    fontSize: opts.size ?? 44,
    fontFamily: opts.font ?? "Montserrat",
    fontWeight: "600",
    fill: c.text,
    textAlign: "center",
    originX: "center",
    originY: "center",
    left: 0,
    top: 0,
    charSpacing: 40,
  });
  const g = new Group([rect, label]);
  const meta: ButtonMeta = { style, action: "none", padX: 64, padY: 30, color: accent };
  g.set({ name: "Butang", btn: meta });
  layoutButton(g);
  return g;
}

// Tukar gaya atau warna utama; warna teks kembali ke lalai gaya
export function applyButtonStyle(g: Group, patch: Partial<Pick<ButtonMeta, "style" | "color">>) {
  const meta = { ...parseButton(g.get("btn"))!, ...patch };
  const { rect, label } = buttonParts(g);
  const c = styleColors(meta.style, meta.color);
  rect.set({ fill: c.fill, stroke: c.stroke, strokeWidth: c.strokeWidth, rx: meta.style === "pill" ? 999 : 18 });
  label.set({ fill: c.text });
  g.set("btn", meta);
  layoutButton(g);
}
