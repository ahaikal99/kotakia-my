// Format tarikh yang deterministik (zon waktu tetap), selamat untuk SSR tanpa hydration mismatch
const dt = new Intl.DateTimeFormat("ms-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export const fmtDateTime = (d: Date | string | null | undefined) => (d ? dt.format(new Date(d)) : null);

// Ringkaskan user-agent kepada "Chrome · macOS"
export function describeDevice(ua: string | null) {
  if (!ua) return "Peranti tidak diketahui";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /curl/i.test(ua)
              ? "curl"
              : "Pelayar";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}

// Tarikh majlis penuh, cth: "Sabtu, 16 Januari 2027, 11:00 PG"
const eventFmt = new Intl.DateTimeFormat("ms-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
export const fmtEvent = (d: Date | string | null | undefined) => (d ? eventFmt.format(new Date(d)) : null);

const dateFmt = new Intl.DateTimeFormat("ms-MY", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", year: "numeric" });
export const fmtDate = (d: Date | string | null | undefined) => (d ? dateFmt.format(new Date(d)) : null);

// ISO -> nilai <input type="datetime-local"> dalam waktu Malaysia (UTC+8)
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  return new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 16);
}

// Pautan WhatsApp ke nombor pelanggan (format Malaysia: 012... -> 6012...)
export function waLink(phone: string | null | undefined, text = "") {
  const n = (phone ?? "").replace(/\D/g, "").replace(/^0/, "60");
  return n.length >= 10 ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}` : null;
}
