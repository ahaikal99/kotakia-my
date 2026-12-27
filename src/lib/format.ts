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
