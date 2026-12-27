// Terbitkan warna app (menu bawah, panel) daripada design supaya serasi dengan setiap template
export type CardTheme = { dark: boolean; surface: string; accent: string; onAccent: string; bg: string };

const hexRe = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
function toRgb(c: string): [number, number, number] | null {
  const s = c.trim();
  if (hexRe.test(s)) {
    let h = s.slice(1);
    if (h.length === 3) h = [...h].map((x) => x + x).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  }
  const m = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
const lum = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const sat = ([r, g, b]: [number, number, number]) => {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  return max === 0 ? 0 : (max - min) / max;
};

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

type Json = Record<string, unknown>;

function backgroundColor(canvas: Json): string | null {
  const bg = canvas.background as unknown;
  if (typeof bg === "string") return bg;
  const stops = (bg as { colorStops?: { color: string }[] } | undefined)?.colorStops;
  if (stops?.length) return stops[Math.floor(stops.length / 2)].color;
  // Tiada latar kanvas: cari segi empat paling besar di lapisan bawah
  const first = (canvas.objects as Json[] | undefined)?.[0];
  return typeof first?.fill === "string" ? (first.fill as string) : null;
}

function* walk(objs: Json[] | undefined): Generator<Json> {
  for (const o of objs ?? []) {
    yield o;
    if (Array.isArray(o.objects)) yield* walk(o.objects as Json[]);
  }
}

export function deriveTheme(canvas: Json): CardTheme {
  const bgHex = backgroundColor(canvas) ?? "#ffffff";
  const bgRgb = toRgb(bgHex) ?? [255, 255, 255];
  const dark = lum(bgRgb) < 0.25;

  // Warna aksen: warna teks/bentuk yang paling "berwarna" dalam design
  let accent: [number, number, number] | null = null;
  let best = 0.25;
  for (const o of walk(canvas.objects as Json[])) {
    for (const key of ["fill", "stroke"] as const) {
      const c = typeof o[key] === "string" ? toRgb(o[key] as string) : null;
      if (!c) continue;
      const l = lum(c);
      if (l < 0.04 || l > 0.85) continue; // abaikan hampir hitam/putih
      const s = sat(c);
      if (s > best) {
        best = s;
        accent = c;
      }
    }
  }
  const a = accent ?? [168, 121, 42];
  const hex = (c: number[]) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  return {
    dark,
    bg: bgHex,
    surface: dark ? "#16130f" : "#ffffff",
    accent: hex(a),
    // Pilih warna teks yang memberi kontras lebih tinggi (WCAG) di atas warna aksen
    onAccent: contrast(lum(a), lum([28, 25, 20])) >= contrast(lum(a), 1) ? "#1c1914" : "#ffffff",
  };
}

export function fontFamilies(canvas: Json) {
  const set = new Set<string>();
  for (const o of walk(canvas.objects as Json[])) if (typeof o.fontFamily === "string") set.add(o.fontFamily);
  return [...set];
}
