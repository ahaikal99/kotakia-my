// Definisi animasi kad (dikongsi editor & app kad). Tiada kebergantungan Fabric.

export type EntranceId =
  | "none" | "fade" | "slide-up" | "slide-down" | "slide-left" | "slide-right"
  | "zoom-in" | "zoom-out" | "pop" | "drop" | "blur" | "spin-in" | "wipe" | "typewriter" | "reveal-down";
export type LoopId = "none" | "float" | "pulse" | "sway" | "spin" | "twinkle" | "heartbeat" | "glow";
export type OpeningId =
  | "slide" | "doors" | "curtain" | "envelope" | "fade"
  | "zoom" | "flip" | "book" | "split" | "iris" | "blur";

export type ObjAnim = { in: EntranceId; dur: number; delay: number; loop: LoopId; loopDur: number };

export const ENTRANCES: { id: EntranceId; label: string; hint?: string }[] = [
  { id: "none", label: "Tiada" },
  { id: "fade", label: "Pudar masuk" },
  { id: "slide-up", label: "Naik dari bawah" },
  { id: "slide-down", label: "Turun dari atas" },
  { id: "slide-left", label: "Masuk dari kanan" },
  { id: "slide-right", label: "Masuk dari kiri" },
  { id: "zoom-in", label: "Zum masuk" },
  { id: "zoom-out", label: "Zum keluar" },
  { id: "pop", label: "Melantun" },
  { id: "drop", label: "Jatuh & lantun" },
  { id: "blur", label: "Kabur ke jelas" },
  { id: "spin-in", label: "Berpusing masuk" },
  { id: "wipe", label: "Tulisan tangan", hint: "Muncul dari kiri ke kanan, sesuai untuk font skrip" },
  { id: "typewriter", label: "Menaip", hint: "Huruf muncul satu demi satu (teks satu baris)" },
  { id: "reveal-down", label: "Terbuka ke bawah", hint: "Muncul dari atas ke bawah, sesuai untuk teks berbilang baris" },
];

export const LOOPS: { id: LoopId; label: string }[] = [
  { id: "none", label: "Tiada" },
  { id: "float", label: "Terapung" },
  { id: "pulse", label: "Berdenyut" },
  { id: "sway", label: "Berayun" },
  { id: "spin", label: "Berpusing" },
  { id: "twinkle", label: "Berkelip" },
  { id: "heartbeat", label: "Degupan jantung" },
  { id: "glow", label: "Bercahaya" },
];

export const OPENINGS: { id: OpeningId; label: string; desc: string; ms: number }[] = [
  { id: "slide", label: "Slaid ke atas", desc: "Sampul ditolak ke atas", ms: 700 },
  { id: "doors", label: "Pintu terbuka", desc: "Dua daun pintu terbuka ke luar", ms: 1500 },
  { id: "curtain", label: "Tirai", desc: "Tirai terbelah ke kiri & kanan", ms: 1300 },
  { id: "envelope", label: "Sampul surat", desc: "Penutup sampul terbuka, kad keluar", ms: 1500 },
  { id: "fade", label: "Pudar", desc: "Sampul pudar perlahan", ms: 800 },
  { id: "zoom", label: "Zum ke dalam", desc: "Sampul membesar & hilang, seperti masuk ke dalam kad", ms: 900 },
  { id: "flip", label: "Flip 3D", desc: "Sampul berpusing ke sisi dan hilang", ms: 1000 },
  { id: "book", label: "Buka buku", desc: "Sampul terbuka dari kiri seperti kulit buku", ms: 1300 },
  { id: "split", label: "Belah atas & bawah", desc: "Sampul terbelah ke atas & ke bawah", ms: 1300 },
  { id: "iris", label: "Bulatan mengecil", desc: "Sampul mengecil menjadi bulatan di tengah", ms: 1000 },
  { id: "blur", label: "Kabur & pudar", desc: "Sampul menjadi kabur lalu pudar", ms: 900 },
];

export const OPENING_IDS = OPENINGS.map((o) => o.id) as [OpeningId, ...OpeningId[]];

export const DEFAULT_ANIM: ObjAnim = { in: "fade", dur: 900, delay: 0, loop: "none", loopDur: 3000 };

const clamp = (n: unknown, min: number, max: number, dflt: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : dflt;

// Baca & sahkan nilai `anim` dari JSON design (null = tiada animasi)
export function parseAnim(raw: unknown): ObjAnim | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const inId = ENTRANCES.some((e) => e.id === r.in) ? (r.in as EntranceId) : "none";
  const loop = LOOPS.some((l) => l.id === r.loop) ? (r.loop as LoopId) : "none";
  if (inId === "none" && loop === "none") return null;
  return {
    in: inId,
    dur: clamp(r.dur, 200, 4000, DEFAULT_ANIM.dur),
    delay: clamp(r.delay, 0, 10000, 0),
    loop,
    loopDur: clamp(r.loopDur, 800, 10000, DEFAULT_ANIM.loopDur),
  };
}

export const parseOpening = (v: unknown): OpeningId => (OPENINGS.some((o) => o.id === v) ? (v as OpeningId) : "slide");
export const openingMs = (id: OpeningId) => OPENINGS.find((o) => o.id === id)!.ms;
