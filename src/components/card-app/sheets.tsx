"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Clock, Copy, Download, MapPin, MessageCircle, Minus, Navigation, Phone, Plus, Send } from "lucide-react";
import { submitRsvp, submitWish, type GuestResult } from "@/lib/card-actions";
import type { CardAppData } from "@/lib/public-card";
import type { GuestWish } from "./slots";
import { countdown, downloadIcs, fmtDate, fmtShort, fmtTime, googleCalendarUrl, waNumber } from "./utils";

const btn = "card-accent flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60";
const btnSoft = "card-soft flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold transition active:scale-[0.98]";
const input = "card-input w-full rounded-2xl px-4 py-3.5 text-[15px] outline-none transition";

function PreviewNote() {
  return <p className="card-soft mt-3 rounded-xl px-3 py-2 text-center text-xs">Mod pratonton: maklum balas tidak disimpan.</p>;
}

// ---------- Kiraan detik (dipakai di skrin utama & Kalendar) ----------
export function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function Countdown({ start, compact }: { start: string; compact?: boolean }) {
  const now = useNow();
  if (now === null) return <div className={compact ? "h-14" : "h-20"} />;
  const c = countdown(new Date(start).getTime(), now);
  if (c.done) return <p className="text-center text-sm font-semibold">Majlis sedang / telah berlangsung</p>;
  const units = [
    [c.days, "Hari"],
    [c.hours, "Jam"],
    [c.minutes, "Minit"],
    [c.seconds, "Saat"],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label={`${c.days} hari ${c.hours} jam lagi`}>
      {units.map(([v, l]) => (
        <div key={l} className={`card-soft rounded-2xl text-center ${compact ? "py-2" : "py-3"}`}>
          <p className={`font-serif font-semibold tabular-nums ${compact ? "text-2xl" : "text-3xl"}`}>{String(v).padStart(2, "0")}</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] opacity-60">{l}</p>
        </div>
      ))}
    </div>
  );
}

// ---------- Kalendar ----------
export function CalendarSheet({ data }: { data: CardAppData }) {
  const d = data.details;
  if (!d.startsAt) return null;
  const location = [d.venue?.name, d.venue?.address].filter(Boolean).join(", ");
  // Dibina semasa klik (perlukan window.location) supaya render server & pelayar sama
  const ev = () => ({ title: d.title || "Majlis", start: d.startsAt!, end: d.endsAt, location, details: `Kad jemputan: ${window.location.href}` });
  return (
    <div className="space-y-5">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] opacity-60">Tarikh & masa</p>
        <p className="mt-2 font-serif text-3xl font-semibold leading-tight">{fmtDate(d.startsAt)}</p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm opacity-80">
          <Clock className="size-4" /> {fmtTime(d.startsAt)}
          {d.endsAt ? ` – ${fmtTime(d.endsAt)}` : ""}
        </p>
      </div>
      <Countdown start={d.startsAt} />
      <div className="space-y-2.5">
        <button type="button" onClick={() => window.open(googleCalendarUrl(ev()), "_blank", "noopener,noreferrer")} className={btn}>
          Simpan di Google Calendar
        </button>
        <button type="button" onClick={() => downloadIcs({ ...ev(), uid: data.slug })} className={btnSoft}>
          <Download className="size-4" /> Apple / Outlook (.ics)
        </button>
      </div>
      <p className="text-center text-xs opacity-60">Peringatan ditetapkan 1 hari sebelum majlis.</p>
    </div>
  );
}

// ---------- Lokasi ----------
export function LocationSheet({ data }: { data: CardAppData }) {
  const v = data.details.venue;
  const [copied, setCopied] = useState(false);
  if (!v) return null;
  const hasCoords = v.lat !== undefined && v.lng !== undefined;
  const q = hasCoords ? `${v.lat},${v.lng}` : `${v.name} ${v.address}`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  const waze = hasCoords ? `https://waze.com/ul?ll=${v.lat},${v.lng}&navigate=yes` : `https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`;
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl">
        <iframe title={`Peta ${v.name}`} src={embed} loading="lazy" className="h-48 w-full border-0" referrerPolicy="no-referrer-when-downgrade" />
      </div>
      <div className="flex items-start gap-3">
        <span className="card-soft mt-0.5 rounded-xl p-2">
          <MapPin className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{v.name}</p>
          <p className="text-sm opacity-75">{v.address}</p>
        </div>
        <button
          type="button"
          aria-label="Salin alamat"
          onClick={async () => {
            await navigator.clipboard.writeText([v.name, v.address].filter(Boolean).join(", "));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="card-soft rounded-xl p-2.5"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <a href={maps} target="_blank" rel="noopener noreferrer" className={btn}>
          <MapPin className="size-4" /> Google Maps
        </a>
        <a href={waze} target="_blank" rel="noopener noreferrer" className={btn}>
          <Navigation className="size-4" /> Waze
        </a>
      </div>
    </div>
  );
}

// ---------- RSVP ----------
const RSVP_KEY = (slug: string) => `kotakia:rsvp:${slug}`;

export function RsvpSheet({ data }: { data: CardAppData }) {
  const r = data.details.rsvp;
  // Panel ini hanya dirender selepas tetamu mengetik (tiada SSR), jadi localStorage selamat dibaca di sini
  const [saved] = useState<{ name?: string; phone?: string }>(() => {
    try {
      return JSON.parse(localStorage.getItem(RSVP_KEY(data.slug)) ?? "{}") ?? {};
    } catch {
      return {};
    }
  });
  const [name, setName] = useState(saved.name ?? "");
  const [phone, setPhone] = useState(saved.phone ?? "");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [pax, setPax] = useState(1);
  const [website, setWebsite] = useState("");
  const [result, setResult] = useState<GuestResult | null>(null);
  const [pending, start] = useTransition();
  const now = useNow();
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    if (result && !result.ok) setResult(null);
  };
  const closed = !!r.deadline && now !== null && new Date(r.deadline).getTime() < now;


  if (closed) return <p className="py-6 text-center opacity-75">RSVP telah ditutup. Terima kasih.</p>;

  if (result?.ok)
    return (
      <div className="space-y-4 py-4 text-center">
        <span className="card-accent mx-auto flex size-16 items-center justify-center rounded-full">
          <Check className="size-8" />
        </span>
        <p className="font-serif text-2xl font-semibold">Terima kasih!</p>
        <p className="text-sm opacity-80">{result.message}</p>
        {data.mode === "preview" && <PreviewNote />}
        <button type="button" onClick={() => setResult(null)} className={btnSoft}>
          Ubah RSVP
        </button>
      </div>
    );

  const submit = () =>
    start(async () => {
      if (attending === null) return setResult({ ok: false, error: "Sila pilih sama ada anda hadir atau tidak." });
      if (data.mode === "preview") {
        return setResult(
          name.trim().length < 2
            ? { ok: false, error: "Sila isi nama anda" }
            : { ok: true, message: attending ? `Kehadiran ${pax} orang telah direkodkan.` : "Maklum balas anda telah direkodkan." },
        );
      }
      const res = await submitRsvp(data.slug, { name, phone, attending, pax, website });
      setResult(res);
      if (res.ok) localStorage.setItem(RSVP_KEY(data.slug), JSON.stringify({ name, phone }));
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-4"
    >
      {r.deadline && <p className="text-center text-sm opacity-75">Sila sahkan kehadiran sebelum {fmtShort(r.deadline)}.</p>}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          [true, "Hadir"],
          [false, "Tidak hadir"],
        ].map(([v, l]) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={attending === v}
            onClick={() => edit(setAttending)(v as boolean)}
            className={`rounded-2xl px-4 py-4 text-sm font-semibold transition ${attending === v ? "card-accent" : "card-soft"}`}
          >
            {l as string}
          </button>
        ))}
      </div>
      <input value={name} onChange={(e) => edit(setName)(e.target.value)} placeholder="Nama penuh" autoComplete="name" aria-label="Nama penuh" className={input} />
      <input
        value={phone}
        onChange={(e) => edit(setPhone)(e.target.value)}
        placeholder="No. telefon (cth: 012-345 6789)"
        inputMode="tel"
        autoComplete="tel"
        aria-label="Nombor telefon"
        className={input}
      />
      {/* Honeypot untuk bot: disembunyikan dari manusia */}
      <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" name="website" />
      {attending && (
        <div className="card-soft flex items-center justify-between rounded-2xl px-4 py-3">
          <span className="text-sm font-medium">Bilangan orang</span>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Kurang" disabled={pax <= 1} onClick={() => setPax((p) => p - 1)} className="card-accent rounded-full p-1.5 disabled:opacity-40">
              <Minus className="size-4" />
            </button>
            <span className="w-6 text-center font-serif text-2xl font-semibold tabular-nums">{pax}</span>
            <button type="button" aria-label="Tambah" disabled={pax >= r.maxPax} onClick={() => setPax((p) => p + 1)} className="card-accent rounded-full p-1.5 disabled:opacity-40">
              <Plus className="size-4" />
            </button>
          </div>
        </div>
      )}
      {result && !result.ok && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600">{result.error}</p>}
      <button type="submit" disabled={pending} className={btn}>
        <Send className="size-4" /> {pending ? "Menghantar..." : "Hantar RSVP"}
      </button>
      {data.mode === "preview" && <PreviewNote />}
    </form>
  );
}

// ---------- Ucapan ----------
// Senarai ucapan dikongsi dengan halaman "Ucapan tetamu" (dipegang oleh CardApp)
export function WishesSheet({ data, list, onAdd }: { data: CardAppData; list: GuestWish[]; onAdd: (w: GuestWish) => void }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      setError(null);
      setNotice(null);
      const res: GuestResult =
        data.mode === "preview"
          ? name.trim().length < 2
            ? { ok: false, error: "Sila isi nama anda" }
            : { ok: true, message: "Terima kasih atas ucapan anda!", pending: false }
          : await submitWish(data.slug, { name, message, website });
      if (!res.ok) return setError(res.error);
      onAdd({ id: `me-${Date.now()}`, name, message, at: new Date().toISOString(), mine: true, pending: !!res.pending });
      setMessage("");
      setNotice(res.message);
    });

  return (
    <div className="space-y-5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-2.5"
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama anda" autoComplete="name" aria-label="Nama anda" className={input} />
        <div className="relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 500))}
            rows={3}
            placeholder="Tulis ucapan & doa untuk tuan rumah..."
            aria-label="Ucapan"
            className={`${input} resize-none`}
          />
          <span className="absolute bottom-2 right-3 text-[10px] opacity-50">{message.length}/500</span>
        </div>
        <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" name="website" />
        {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p>}
        {notice && <p className="card-soft rounded-xl px-3 py-2 text-sm">{notice}</p>}
        <button type="submit" disabled={pending || !message.trim()} className={btn}>
          <Send className="size-4" /> {pending ? "Menghantar..." : "Hantar Ucapan"}
        </button>
        {data.mode === "preview" && <PreviewNote />}
      </form>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] opacity-60">{list.length} ucapan</p>
        {list.length === 0 ? (
          <p className="py-6 text-center text-sm opacity-60">Jadilah yang pertama menghantar ucapan.</p>
        ) : (
          <ul className="space-y-3">
            {list.map((w) => (
              <li key={w.id} className="card-soft rounded-2xl p-4">
                <p className="text-[15px] leading-relaxed">{w.message}</p>
                <p className="mt-2 text-xs font-semibold opacity-70">
                  — {w.name}
                  {w.pending && <span className="ml-2 font-normal opacity-80">(menunggu semakan)</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- Hubungi ----------
export function ContactSheet({ data }: { data: CardAppData }) {
  return (
    <ul className="space-y-3">
      {data.details.contacts.map((c, i) => (
        <li key={i} className="card-soft flex items-center gap-3 rounded-2xl p-4">
          <span className="card-accent flex size-11 shrink-0 items-center justify-center rounded-full font-serif text-lg font-semibold">
            {c.name.replace(/^(Encik|Puan|Cik|Tuan|Dato'?|Datin)\s+/i, "").charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{c.name}</p>
            {c.role && <p className="truncate text-xs opacity-70">{c.role}</p>}
          </div>
          <a
            href={`https://wa.me/${waNumber(c.phone)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${c.name}`}
            className="card-accent rounded-full p-3"
          >
            <MessageCircle className="size-5" />
          </a>
          <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} aria-label={`Telefon ${c.name}`} className="card-input rounded-full p-3">
            <Phone className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
