"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { Card, CardHeader } from "@/components/admin/card";
import { inputCls } from "@/components/admin/modal";
import { Switch } from "@/components/admin/switch";
import { saveMyCard, type CardInput } from "@/lib/customer-actions";
import { SCHEDULE_MAX, videoEmbed, type SlotKind } from "@/lib/card-slots";
import type { SongChoice } from "@/lib/customer";
import { GalleryManager } from "./gallery-manager";
import { SongPicker } from "./song-picker";

type FieldDef = { key: string; label: string; placeholder: string };

function Label({ htmlFor, children, hint }: { htmlFor?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium">
        {children}
      </label>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function CardForm({
  cardId,
  fields,
  initial,
  slots,
  gallery,
  songs,
  templateSong,
}: {
  cardId: string;
  fields: FieldDef[];
  initial: CardInput;
  slots: SlotKind[];
  gallery: { key: string; url: string }[];
  songs: SongChoice[];
  templateSong: SongChoice | null;
}) {
  const router = useRouter();
  const [v, setV] = useState<CardInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof CardInput>(k: K, val: CardInput[K]) => {
    setSaved(false);
    setV((o) => ({ ...o, [k]: val }));
  };
  const contacts = v.contacts;
  const schedule = v.schedule ?? [];
  const setRow = (i: number, patch: Partial<(typeof schedule)[number]>) => set("schedule", schedule.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const moveRow = (i: number, d: -1 | 1) => {
    const next = [...schedule];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set("schedule", next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await saveMyCard(cardId, v);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setSaved(true);
      router.push(`/akaun/kad/${cardId}`);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {fields.length > 0 && (
        <Card>
          <CardHeader title="Teks pada kad" subtitle="Dipaparkan pada design kad anda" />
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`f-${f.key}`}>{f.label}</Label>
                <input
                  id={`f-${f.key}`}
                  value={v.values[f.key] ?? ""}
                  maxLength={200}
                  placeholder={f.placeholder}
                  onChange={(e) => set("values", { ...v.values, [f.key]: e.target.value })}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Maklumat majlis" subtitle="Untuk kalendar, kiraan detik dan peta tetamu" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="title" hint="Tajuk ringkas, cth: Walimatulurus Arif & Najihah">Nama majlis</Label>
            <input id="title" value={v.title} maxLength={120} onChange={(e) => set("title", e.target.value)} className={inputCls} />
          </div>
          <div>
            <Label htmlFor="starts">Mula</Label>
            <input id="starts" type="datetime-local" value={v.startsAt ?? ""} onChange={(e) => set("startsAt", e.target.value)} className={inputCls} />
          </div>
          <div>
            <Label htmlFor="ends">Tamat</Label>
            <input id="ends" type="datetime-local" value={v.endsAt ?? ""} min={v.startsAt || undefined} onChange={(e) => set("endsAt", e.target.value)} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="venue">Nama tempat</Label>
            <input id="venue" value={v.venueName} maxLength={120} placeholder="Dewan Seri Melati" onChange={(e) => set("venueName", e.target.value)} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address" hint="Digunakan untuk butang Waze dan Google Maps">Alamat penuh</Label>
            <textarea id="address" rows={2} value={v.venueAddress} maxLength={300} onChange={(e) => set("venueAddress", e.target.value)} className={inputCls} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Kenalan"
          subtitle="Tetamu boleh terus hubungi atau WhatsApp (maksimum 6)"
          action={
            contacts.length < 6 && (
              <button type="button" onClick={() => set("contacts", [...contacts, { name: "", role: "", phone: "" }])} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-gold-300">
                <Plus className="size-4" /> Tambah
              </button>
            )
          }
        />
        {contacts.length === 0 ? (
          <p className="rounded-xl bg-cream py-6 text-center text-sm text-muted">Tiada kenalan. Menu &quot;Hubungi&quot; tidak dipaparkan pada kad.</p>
        ) : (
          <div className="space-y-3">
            {contacts.map((c, i) => {
              const upd = (patch: Partial<typeof c>) => set("contacts", contacts.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div key={i} className="grid gap-2 rounded-xl bg-cream p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <input aria-label={`Nama kenalan ${i + 1}`} value={c.name} maxLength={60} placeholder="Nama" onChange={(e) => upd({ name: e.target.value })} className={inputCls} />
                  <input aria-label={`Hubungan kenalan ${i + 1}`} value={c.role ?? ""} maxLength={60} placeholder="Bapa pengantin" onChange={(e) => upd({ role: e.target.value })} className={inputCls} />
                  <input aria-label={`Telefon kenalan ${i + 1}`} value={c.phone} type="tel" inputMode="tel" maxLength={20} placeholder="012-345 6789" onChange={(e) => upd({ phone: e.target.value })} className={inputCls} />
                  <button type="button" aria-label={`Buang kenalan ${i + 1}`} onClick={() => set("contacts", contacts.filter((_, j) => j !== i))} className="grid size-10 place-items-center self-center rounded-xl text-muted hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {v.schedule && (
        <Card>
          <CardHeader
            title="Tentatif majlis"
            subtitle={`Dipaparkan pada halaman Tentatif kad anda (maksimum ${SCHEDULE_MAX} baris)`}
            action={
              schedule.length < SCHEDULE_MAX && (
                <button type="button" onClick={() => set("schedule", [...schedule, { time: "", title: "" }])} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-gold-300">
                  <Plus className="size-4" /> Tambah
                </button>
              )
            }
          />
          {schedule.length === 0 ? (
            <p className="rounded-xl bg-cream py-6 text-center text-sm text-muted">Tiada aturcara. Tetamu akan melihat &quot;Tentatif majlis akan dikemas kini&quot;.</p>
          ) : (
            <ol className="space-y-2">
              {schedule.map((r, i) => (
                <li key={i} className="grid items-center gap-2 rounded-xl bg-cream p-3 sm:grid-cols-[10rem_1fr_auto]">
                  <input aria-label={`Masa ${i + 1}`} value={r.time} maxLength={40} placeholder="11:00 pagi" onChange={(e) => setRow(i, { time: e.target.value })} className={inputCls} />
                  <input aria-label={`Acara ${i + 1}`} value={r.title} maxLength={80} placeholder="Nama acara" onChange={(e) => setRow(i, { title: e.target.value })} className={inputCls} />
                  <div className="flex items-center justify-end gap-0.5">
                    <button type="button" aria-label={`Alih baris ${i + 1} ke atas`} disabled={i === 0} onClick={() => moveRow(i, -1)} className="grid size-9 place-items-center rounded-xl text-muted hover:bg-white hover:text-ink disabled:opacity-30">
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" aria-label={`Alih baris ${i + 1} ke bawah`} disabled={i === schedule.length - 1} onClick={() => moveRow(i, 1)} className="grid size-9 place-items-center rounded-xl text-muted hover:bg-white hover:text-ink disabled:opacity-30">
                      <ArrowDown className="size-4" />
                    </button>
                    <button type="button" aria-label={`Buang baris ${i + 1}`} onClick={() => set("schedule", schedule.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-xl text-muted hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {slots.includes("gallery") && (
        <Card>
          <CardHeader title="Galeri gambar" subtitle="Dipaparkan pada halaman Galeri kad anda. Tetamu boleh leret dan buka gambar penuh." />
          <GalleryManager cardId={cardId} initial={gallery} />
        </Card>
      )}

      {slots.includes("video") && (
        <Card>
          <CardHeader title="Video pra-perkahwinan" subtitle="Dipaparkan pada halaman Video kad anda" />
          <Label htmlFor="video" hint="Tampal pautan YouTube atau Vimeo. Kosongkan jika tiada video.">Pautan video</Label>
          <input
            id="video"
            type="url"
            inputMode="url"
            value={v.video}
            maxLength={300}
            placeholder="https://youtu.be/..."
            onChange={(e) => set("video", e.target.value)}
            aria-invalid={!!v.video.trim() && !videoEmbed(v.video)}
            className={inputCls}
          />
          {v.video.trim() &&
            (videoEmbed(v.video) ? (
              <div className="mt-3 aspect-video overflow-hidden rounded-xl bg-black">
                <iframe src={videoEmbed(v.video)!} title="Pratonton video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full" />
              </div>
            ) : (
              <p className="mt-2 text-xs text-red-600">Pautan ini tidak dikenali. Guna pautan YouTube atau Vimeo.</p>
            ))}
        </Card>
      )}

      <Card>
        <CardHeader title="Lagu latar" subtitle="Dimainkan bila tetamu membuka kad anda. Tekan ▶ untuk dengar dahulu." />
        <SongPicker songs={songs} templateSong={templateSong} value={v.song} onChange={(s) => set("song", s)} />
      </Card>

      <Card>
        <CardHeader title="RSVP & ucapan" />
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Terima RSVP</p>
              <p className="text-xs text-muted">Tetamu sahkan kehadiran dari kad</p>
            </div>
            <Switch checked={v.rsvpEnabled} onChange={(on) => set("rsvpEnabled", on)} label="Terima RSVP" />
          </div>
          {v.rsvpEnabled && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="deadline" hint="Kosongkan jika tiada had">Tarikh akhir RSVP</Label>
                <input id="deadline" type="datetime-local" value={v.rsvpDeadline ?? ""} max={v.startsAt || undefined} onChange={(e) => set("rsvpDeadline", e.target.value)} className={inputCls} />
              </div>
              <div>
                <Label htmlFor="maxpax" hint="Bilangan orang bagi setiap jawapan">Maksimum orang</Label>
                <input id="maxpax" type="number" min={1} max={20} value={v.maxPax} onChange={(e) => set("maxPax", Number(e.target.value) || 1)} className={inputCls} />
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
            <div>
              <p className="text-sm font-medium">Terima ucapan tetamu</p>
              <p className="text-xs text-muted">
                Ucapan baharu boleh disemak dahulu sebelum dipaparkan
                {slots.includes("wishes") && ". Ucapan juga dipaparkan pada halaman Ucapan kad anda."}
              </p>
            </div>
            <Switch checked={v.wishesEnabled} onChange={(on) => set("wishesEnabled", on)} label="Terima ucapan" />
          </div>
        </div>
      </Card>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="sticky bottom-32 z-10 flex items-center justify-end gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
        {saved && (
          <span className="mr-auto flex items-center gap-1.5 pl-2 text-sm text-emerald-700">
            <CheckCircle2 className="size-4" /> Disimpan
          </span>
        )}
        <Link href={`/akaun/kad/${cardId}`} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:bg-cream">
          Batal
        </Link>
        <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-70">
          {pending && <LoaderCircle className="size-4 animate-spin" />} Simpan perubahan
        </button>
      </div>
    </form>
  );
}
