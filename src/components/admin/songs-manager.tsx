"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileAudio, Music, Pause, Pencil, Play, Trash2, Upload } from "lucide-react";
import { Button, Pill } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { Switch } from "./switch";
import { deleteSong, setSongActive, updateSong } from "@/lib/song-actions";
import { fmtDuration, fmtSize, SONG_ACCEPT, SONG_EXT, SONG_MAX_BYTES, titleFromFile } from "@/lib/song-format";
import type { ActionResult } from "@/lib/template-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Song = {
  id: string;
  title: string;
  artist: string | null;
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number | null;
  isActive: boolean;
  usage: number;
};

const FORMAT: Record<string, string> = { "audio/mpeg": "MP3", "audio/mp4": "M4A", "audio/aac": "AAC" };

const tryPlay = (a: HTMLAudioElement, onFail: () => void) => void a.play().catch(onFail);

export function SongsManager({ songs }: { songs: Song[] }) {
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<Song | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const player = usePlayer(() => setError("Lagu tidak dapat dimainkan. Cuba tekan butang main sekali lagi."));

  const run = (fn: () => Promise<ActionResult>) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };

  const active = songs.filter((s) => s.isActive).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">{songs.length}</span> lagu ·{" "}
          <span className="font-semibold text-ink">{active}</span> aktif (boleh dipilih untuk kad)
        </p>
        <Button onClick={() => setUploading(true)}>
          <Upload className="size-4 text-gold-400" /> Muat Naik Lagu
        </Button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}

      {songs.length === 0 ? (
        <button
          type="button"
          onClick={() => setUploading(true)}
          className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-white px-6 py-16 text-center hover:border-gold-300"
        >
          <span className="grid size-14 place-items-center rounded-full bg-gold-50">
            <Music className="size-6 text-gold-700" />
          </span>
          <span className="font-serif text-2xl font-semibold">Belum ada lagu</span>
          <span className="text-sm text-muted">Muat naik fail MP3 atau M4A (maksimum 15MB).</span>
        </button>
      ) : (
        <ul className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white ${pending ? "opacity-70" : ""}`}>
          {songs.map((s) => {
            const playing = player.current === s.id && player.playing;
            return (
              <li key={s.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 ${s.isActive ? "" : "bg-cream/40"}`}>
                <button
                  type="button"
                  onClick={() => player.toggle(s.id, s.url)}
                  aria-label={playing ? `Jeda ${s.title}` : `Main ${s.title}`}
                  className={`grid size-11 shrink-0 place-items-center rounded-full transition ${playing ? "bg-gold-400 text-ink" : "bg-ink text-white hover:bg-ink-soft"}`}
                >
                  {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
                </button>

                <div className="min-w-0 flex-1 basis-56">
                  <p className={`truncate font-semibold ${s.isActive ? "" : "text-muted"}`}>{s.title}</p>
                  <p className="truncate text-sm text-muted">{s.artist || "Artis tidak dinyatakan"}</p>
                  {player.current === s.id && (
                    <input
                      type="range"
                      min={0}
                      max={player.duration || 0}
                      step={0.1}
                      value={player.time}
                      onChange={(e) => player.seek(Number(e.target.value))}
                      aria-label={`Kedudukan ${s.title}`}
                      className="mt-2 w-full max-w-md accent-gold-600"
                    />
                  )}
                </div>

                <div className="flex items-center gap-3 text-sm tabular-nums text-muted">
                  <span className="w-20 text-right">
                    {player.current === s.id ? `${fmtDuration(player.time)} / ` : ""}
                    {fmtDuration(s.durationSec)}
                  </span>
                  <span className="w-16 text-right">{fmtSize(s.sizeBytes)}</span>
                  <Pill tone="stone" dot={false}>
                    {FORMAT[s.mimeType] ?? "Audio"}
                  </Pill>
                  <span className="w-28">
                    {s.usage > 0 ? <Pill tone="gold">{s.usage} kad</Pill> : <span className="text-xs">Belum digunakan</span>}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Switch
                    checked={s.isActive}
                    label={`Aktifkan ${s.title}`}
                    disabled={pending}
                    onChange={(v) => run(() => setSongActive(s.id, v))}
                  />
                  <button type="button" onClick={() => setEditing(s)} aria-label={`Ubah ${s.title}`} className="rounded-lg p-2 text-muted hover:bg-cream hover:text-ink">
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Padam ${s.title}`}
                    disabled={pending}
                    onClick={async () => {
                      if (!(await confirmDialog({ title: `Padam lagu “${s.title}”?`, message: "Fail akan dibuang terus.", confirmLabel: "Padam", danger: true }))) return;
                      if (player.current === s.id) player.stop();
                      run(() => deleteSong(s.id));
                    }}
                    className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs text-muted">
        Pastikan anda mempunyai hak untuk menggunakan lagu yang dimuat naik (lagu sendiri, bebas royalti atau berlesen).
      </p>

      {uploading && <UploadModal onClose={() => setUploading(false)} />}
      {editing && <EditModal song={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

// Satu pemain audio dikongsi: hanya satu lagu dimainkan pada satu masa
function usePlayer(onFail: () => void) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => () => audio.current?.pause(), []);

  const get = () => {
    if (!audio.current) {
      const a = new Audio();
      a.preload = "metadata";
      a.onplay = () => setPlaying(true);
      a.onpause = () => setPlaying(false);
      a.ontimeupdate = () => setTime(a.currentTime);
      a.onloadedmetadata = () => setDuration(a.duration);
      a.onended = () => setTime(0);
      audio.current = a;
    }
    return audio.current;
  };

  return {
    current,
    playing,
    time,
    duration,
    toggle(id: string, url: string) {
      const a = get();
      if (current !== id) {
        a.src = url;
        setCurrent(id);
        setTime(0);
        setDuration(0);
        tryPlay(a, onFail);
      } else if (a.paused) tryPlay(a, onFail);
      else a.pause();
    },
    seek(t: number) {
      if (audio.current) audio.current.currentTime = t;
    },
    stop() {
      audio.current?.pause();
      setCurrent(null);
    },
  };
}

// Baca tempoh lagu di pelayar
function readDuration(file: File) {
  return new Promise<number | null>((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const end = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    a.preload = "metadata";
    a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? Math.round(a.duration) : null);
    a.onerror = () => end(null);
    a.src = url;
  });
}

function UploadModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!(SONG_EXT as readonly string[]).includes(ext)) return setError("Format lagu mesti MP3 atau M4A/AAC");
    if (f.size > SONG_MAX_BYTES) return setError(`Fail ${fmtSize(f.size)} melebihi had 15MB`);
    const d = await readDuration(f);
    if (d === null) return setError("Fail ini tidak dapat dimainkan. Cuba fail MP3 lain.");
    setFile(f);
    setDuration(d);
    setPreview(URL.createObjectURL(f));
    if (!title) setTitle(titleFromFile(f.name));
  };

  const submit = () => {
    if (!file) return setError("Pilih fail lagu dahulu");
    if (!title.trim()) return setError("Tajuk lagu diperlukan");
    setError(null);
    const form = new FormData();
    form.set("file", file);
    form.set("title", title);
    form.set("artist", artist);
    if (duration) form.set("duration", String(duration));

    // XHR (bukan fetch) supaya kemajuan muat naik boleh dipaparkan
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/songs");
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body: { ok: boolean; error?: string } = { ok: false };
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status === 401) return router.push("/admin/login?next=/admin/lagu");
      if (!body.ok) {
        setProgress(null);
        return setError(body.error ?? "Muat naik gagal. Cuba lagi.");
      }
      router.refresh();
      onClose();
    };
    xhr.onerror = () => {
      setProgress(null);
      setError("Sambungan terputus. Cuba lagi.");
    };
    setProgress(0);
    xhr.send(form);
  };

  const busy = progress !== null;

  return (
    <Modal
      title="Muat Naik Lagu"
      subtitle="MP3 atau M4A/AAC · maksimum 15MB"
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button onClick={submit} disabled={busy || !file}>
            <Upload className="size-4 text-gold-400" /> {busy ? `Memuat naik ${progress}%` : "Muat Naik"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <input ref={input} type="file" accept={SONG_ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
        {file ? (
          <div className="space-y-3 rounded-xl border border-line bg-cream/50 p-4">
            <div className="flex items-center gap-3">
              <FileAudio className="size-8 shrink-0 text-gold-700" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{file.name}</p>
                <p className="text-xs text-muted">
                  {fmtSize(file.size)} · {fmtDuration(duration)}
                </p>
              </div>
              {!busy && (
                <button type="button" onClick={() => input.current?.click()} className="text-sm font-semibold text-gold-700 hover:underline">
                  Tukar
                </button>
              )}
            </div>
            {preview && <audio src={preview} controls className="w-full" />}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              pick(e.dataTransfer.files[0]);
            }}
            className={`flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${over ? "border-gold-400 bg-gold-50" : "border-line hover:border-gold-300"}`}
          >
            <Upload className="size-6 text-gold-700" />
            <span className="text-sm font-semibold">Pilih fail lagu atau seret ke sini</span>
            <span className="text-xs text-muted">MP3, M4A atau AAC (dimainkan di semua telefon termasuk iPhone)</span>
          </button>
        )}

        <Field label="Tajuk lagu">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} disabled={busy} className={inputCls} placeholder="cth: Selamat Pengantin Baru" />
        </Field>
        <Field label="Artis" hint="Pilihan">
          <input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={100} disabled={busy} className={inputCls} />
        </Field>

        {busy && (
          <div className="h-2 overflow-hidden rounded-full bg-cream" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan muat naik">
            <div className="h-full bg-gold-500 transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Modal>
  );
}

function EditModal({ song, onClose }: { song: Song; onClose: () => void }) {
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const r = await updateSong(song.id, { title, artist });
      if (r.ok) onClose();
      else setError(r.error);
    });

  return (
    <Modal
      title="Ubah Lagu"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save} disabled={pending}>
            Simpan
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Tajuk lagu">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} className={inputCls} />
        </Field>
        <Field label="Artis" hint="Pilihan">
          <input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={100} className={inputCls} />
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    </Modal>
  );
}
