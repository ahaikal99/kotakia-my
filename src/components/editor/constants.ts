// Pemalar untuk editor design

// Senarai font kini datang dari database (menu Font). Jenis yang editor perlukan:
export type EditorFont = {
  family: string;
  label: string;
  group: string;
  source: "google" | "upload";
  googleSpec: string | null;
  fileUrl: string | null;
  isActive: boolean;
};

export type EditorAsset = { id: string; name: string; kind: string; url: string };
export type EditorSong = { id: string; title: string; artist: string | null; url: string; durationSec: number | null };

export const CANVAS_SIZES = [
  { id: "phone", label: "Potret Telefon", width: 1080, height: 1920, note: "1080 × 1920 · WhatsApp & IG Story" },
  { id: "a5", label: "Kad A5", width: 1240, height: 1748, note: "1240 × 1748 · boleh dicetak" },
  { id: "square", label: "Segi Empat", width: 1080, height: 1080, note: "1080 × 1080 · hantaran IG" },
] as const;

export type CanvasSize = (typeof CANVAS_SIZES)[number];

// Medan dinamik: pelanggan isi nilai ini, sistem ganti {{kunci}} dalam design
export const FIELDS = [
  { key: "nama_pengantin_lelaki", label: "Nama pengantin lelaki", sample: "Arif" },
  { key: "nama_pengantin_perempuan", label: "Nama pengantin perempuan", sample: "Najihah" },
  { key: "nama_ibu_bapa", label: "Nama ibu bapa", sample: "Encik Hamid & Puan Zaitun" },
  { key: "nama_anak", label: "Nama anak", sample: "Muhammad Rayyan" },
  { key: "nama_majlis", label: "Nama majlis", sample: "Majlis Makan Malam Tahunan" },
  { key: "tarikh_majlis", label: "Tarikh majlis", sample: "Sabtu, 16 Januari 2027" },
  { key: "masa_majlis", label: "Masa majlis", sample: "11:00 pagi – 4:00 petang" },
  { key: "lokasi_majlis", label: "Lokasi majlis", sample: "Dewan Seri Melati, Shah Alam" },
  // Diisi automatik dari pautan kad (?untuk=Nama), bukan oleh pelanggan
  { key: "nama_tetamu", label: "Nama tetamu", sample: "Encik Ali & Keluarga" },
] as const;

export const FIELD_RE = /\{\{\s*([a-z0-9_]+)\s*\}\}/g;

export const SWATCHES = [
  "#1c1914", "#ffffff", "#faf7f2", "#c9a24a", "#a8792a", "#8a6220",
  "#6b4c1c", "#e8d4a6", "#7f1d1d", "#be185d", "#f9a8d4", "#fce7f3",
  "#065f46", "#a7f3d0", "#1e3a8a", "#bfdbfe", "#6b7280", "#d6d3d1",
];

export const BACKGROUNDS: { label: string; value: string | { from: string; to: string } }[] = [
  { label: "Krim", value: "#faf7f2" },
  { label: "Putih", value: "#ffffff" },
  { label: "Hitam", value: "#1c1914" },
  { label: "Hijau zamrud", value: "#0f3d33" },
  { label: "Maroon", value: "#4a1520" },
  { label: "Biru malam", value: "#13203b" },
  { label: "Emas lembut", value: { from: "#fbf7ee", to: "#e8d4a6" } },
  { label: "Pastel merah jambu", value: { from: "#fff1f5", to: "#fbcfe0" } },
  { label: "Pastel hijau", value: { from: "#f0fdf6", to: "#bfe8d3" } },
  { label: "Senja", value: { from: "#fde7d3", to: "#c98a9a" } },
  { label: "Malam emas", value: { from: "#2a251e", to: "#0e0c0a" } },
  { label: "Langit", value: { from: "#eef6ff", to: "#bcd4f4" } },
];
