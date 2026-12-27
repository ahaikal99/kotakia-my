// Butang dalam design kad (dikongsi editor & app kad). Disimpan sebagai sifat `btn` pada Group.

export type ButtonStyle = "fill" | "pill" | "outline" | "soft";
export type ButtonAction = "none" | "rsvp" | "lokasi" | "kalendar" | "ucapan" | "hubungi" | "url";
export type ButtonMeta = { style: ButtonStyle; action: ButtonAction; url?: string; padX: number; padY: number; color: string };

export const BUTTON_STYLES: { id: ButtonStyle; label: string }[] = [
  { id: "fill", label: "Penuh" },
  { id: "pill", label: "Bulat" },
  { id: "outline", label: "Garis luar" },
  { id: "soft", label: "Lembut" },
];

export const BUTTON_ACTIONS: { id: ButtonAction; label: string }[] = [
  { id: "none", label: "Tiada (hiasan sahaja)" },
  { id: "rsvp", label: "Buka RSVP" },
  { id: "lokasi", label: "Buka lokasi / peta" },
  { id: "kalendar", label: "Simpan tarikh (kalendar)" },
  { id: "ucapan", label: "Buka ucapan tetamu" },
  { id: "hubungi", label: "Hubungi tuan rumah" },
  { id: "url", label: "Buka pautan web" },
];

// Hanya pautan http(s) dibenarkan (halang javascript: dan sebagainya)
export function safeUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 500) return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function parseButton(raw: unknown): ButtonMeta | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const style = BUTTON_STYLES.some((s) => s.id === r.style) ? (r.style as ButtonStyle) : "fill";
  const action = BUTTON_ACTIONS.some((a) => a.id === r.action) ? (r.action as ButtonAction) : "none";
  const n = (v: unknown, d: number) => (typeof v === "number" && v >= 0 && v <= 400 ? v : d);
  const color = typeof r.color === "string" && /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : "#c9a24a";
  return { style, action, url: safeUrl(r.url) ?? undefined, padX: n(r.padX, 64), padY: n(r.padY, 32), color };
}
