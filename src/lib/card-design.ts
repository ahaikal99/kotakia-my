// Struktur design berbilang halaman (dikongsi editor, pelayan & app kad).
// `canvas` kekal sebagai halaman utama supaya design lama terus berfungsi.

export const MAX_PAGES = 10; // halaman tambahan selain halaman utama

export type DesignPage = { id: string; name: string; canvas: Record<string, unknown> };
export type MusicTrigger = "open" | "delay" | "page";
export type MusicSettings = { songId?: string; trigger: MusicTrigger; delay: number; pageId?: string; startAt: number };

export const MUSIC_TRIGGERS: { id: MusicTrigger; label: string; desc: string }[] = [
  { id: "open", label: "Bila kad dibuka", desc: "Lagu mula sebaik tetamu tekan Buka Kad" },
  { id: "delay", label: "Selepas beberapa saat", desc: "Lagu mula selepas kad dibuka, ikut saat yang ditetapkan" },
  { id: "page", label: "Bila sampai halaman tertentu", desc: "Lagu mula bila tetamu skrol ke halaman yang dipilih" },
];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);

type DesignLike = { canvas: Record<string, unknown>; pages?: unknown; cover?: unknown; music?: unknown };

// Semua halaman kandungan mengikut susunan (utama dahulu)
export function designPages(d: DesignLike): DesignPage[] {
  const extra = Array.isArray(d.pages)
    ? d.pages
        .filter((p): p is DesignPage => isObj(p) && typeof p.id === "string" && isObj(p.canvas))
        .slice(0, MAX_PAGES)
        .map((p) => ({ id: p.id, name: typeof p.name === "string" ? p.name : "Halaman", canvas: p.canvas }))
    : [];
  return [{ id: "main", name: "Utama", canvas: d.canvas }, ...extra];
}

export const designCover = (d: DesignLike) => (isObj(d.cover) && isObj(d.cover.canvas) ? (d.cover.canvas as Record<string, unknown>) : null);

export function parseMusic(raw: unknown): MusicSettings {
  const r = isObj(raw) ? raw : {};
  const trigger = MUSIC_TRIGGERS.some((t) => t.id === r.trigger) ? (r.trigger as MusicTrigger) : "open";
  return {
    songId: typeof r.songId === "string" && /^[0-9a-f-]{36}$/i.test(r.songId) ? r.songId : undefined,
    trigger,
    delay: num(r.delay, 0, 120),
    pageId: typeof r.pageId === "string" ? r.pageId : undefined,
    startAt: num(r.startAt, 0, 600),
  };
}
