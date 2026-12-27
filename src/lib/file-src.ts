// Alamat gambar dalam design disimpan RELATIF (/api/files/...) supaya design kekal
// berfungsi bila dipindah antara domain (local -> VPS, tukar domain, dll).

const FILES_ABS = /^https?:\/\/[^/]+(\/api\/files\/[^\s"]*)$/i;

/** Tukar alamat penuh kepada relatif: fail storan kita, atau mana-mana URL dari `origin` sendiri. */
export function relativeSrc(src: string, origin?: string) {
  const m = FILES_ABS.exec(src);
  if (m) return m[1];
  if (origin && src.startsWith(`${origin}/`)) return src.slice(origin.length);
  return src;
}

/** Normalkan semua `src` dalam JSON design (termasuk dalam kumpulan & latar). Pulangkan salinan baru. */
export function relativizeSrcs<T>(value: T): T {
  if (Array.isArray(value)) return value.map(relativizeSrcs) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = k === "src" && typeof v === "string" ? relativeSrc(v) : relativizeSrcs(v);
    return out as T;
  }
  return value;
}
