// Utiliti warna kecil untuk latar gradient (pudar <-> pekat)

type RGB = [number, number, number];

export function parseHex(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

export const toHex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

/** Campur warna dengan putih: k=0 warna asal, k=1 putih */
export function fade(hex: string, k: number) {
  const c = parseHex(hex) ?? [255, 255, 255];
  return toHex(c.map((v) => v + (255 - v) * k) as RGB);
}

const lum = ([r, g, b]: RGB) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export type FadeGradient = { base: string; fadeTop: boolean; amount: number };

/** Teka warna utama, arah & tahap pudar dari dua warna gradient (atas, bawah) */
export function readFade(top: string, bottom: string): FadeGradient {
  const t = parseHex(top) ?? [255, 255, 255];
  const b = parseHex(bottom) ?? [255, 255, 255];
  const fadeTop = lum(t) >= lum(b);
  const [light, dark] = fadeTop ? [t, b] : [b, t];
  // k = (pudar - asal) / (255 - asal), purata saluran yang bermakna
  const ks = dark.map((d, i) => (d < 250 ? (light[i] - d) / (255 - d) : NaN)).filter((k) => Number.isFinite(k));
  const amount = ks.length ? Math.max(0, Math.min(1, ks.reduce((a, k) => a + k, 0) / ks.length)) : 0.8;
  return { base: toHex(dark), fadeTop, amount };
}

export function fadeStops({ base, fadeTop, amount }: FadeGradient) {
  const light = fade(base, amount);
  return fadeTop ? { from: light, to: base } : { from: base, to: light };
}
