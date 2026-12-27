const TZ = "Asia/Kuala_Lumpur";

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("ms-MY", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("ms-MY", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .replace("PG", "pagi")
    .replace("PTG", "petang");
export const fmtShort = (iso: string) =>
  new Intl.DateTimeFormat("ms-MY", { timeZone: TZ, day: "numeric", month: "short" }).format(new Date(iso));

// 012-345 6789 / +60 12... -> 60123456789 (untuk wa.me)
export function waNumber(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "6" + d;
  return d;
}

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export function googleCalendarUrl(o: { title: string; start: string; end?: string; location: string; details: string }) {
  const end = o.end ?? new Date(new Date(o.start).getTime() + 3 * 3600 * 1000).toISOString();
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: o.title,
    dates: `${icsDate(o.start)}/${icsDate(end)}`,
    location: o.location,
    details: o.details,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function downloadIcs(o: { title: string; start: string; end?: string; location: string; details: string; uid: string }) {
  const end = o.end ?? new Date(new Date(o.start).getTime() + 3 * 3600 * 1000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kotakia//Ecard//MS",
    "BEGIN:VEVENT",
    `UID:${o.uid}@kotakia.my`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(o.start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(o.title)}`,
    `LOCATION:${icsEscape(o.location)}`,
    `DESCRIPTION:${icsEscape(o.details)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(o.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${o.uid}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function countdown(targetMs: number, nowMs: number) {
  const diff = Math.max(0, targetMs - nowMs);
  return {
    done: diff === 0,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}
