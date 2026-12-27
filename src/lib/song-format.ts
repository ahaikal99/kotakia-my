// Dikongsi oleh pelayan & pelayar: format lagu yang diterima
export const SONG_MAX_BYTES = 15 * 1024 * 1024;
export const SONG_EXT = ["mp3", "m4a", "aac"] as const;
export const SONG_ACCEPT = ".mp3,.m4a,.aac,audio/mpeg,audio/mp4,audio/aac";

export const fmtDuration = (s: number | null | undefined) =>
  s == null ? "–" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export const fmtSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

// Tajuk lalai dari nama fail: "arif_najihah-lagu-01.mp3" -> "arif najihah lagu 01"
export const titleFromFile = (name: string) =>
  name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
