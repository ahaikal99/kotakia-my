"use client";

import { useEffect, useRef, useState } from "react";
import { Check, LayoutTemplate, Pause, Play, Search, VolumeX } from "lucide-react";
import type { SongChoice } from "@/lib/customer";

type Value = "template" | "none" | (string & {});

const fmtDur = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "");
const SEARCH_FROM = 8; // papar kotak carian bila lagu melebihi bilangan ini

// Pilih lagu latar kad. Setiap lagu boleh didengar dahulu (satu lagu dimainkan pada satu masa).
export function SongPicker({
  songs,
  templateSong,
  value,
  onChange,
}: {
  songs: SongChoice[];
  templateSong: SongChoice | null;
  value: Value;
  onChange: (v: Value) => void;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = (s: SongChoice) => {
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.onended = () => setPlaying(null);
    }
    const a = audio.current;
    if (playing === s.id) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = s.url;
    a.currentTime = 0;
    a.play().then(
      () => setPlaying(s.id),
      () => setPlaying(null),
    );
  };

  const term = q.trim().toLowerCase();
  const list = term ? songs.filter((s) => `${s.title} ${s.artist ?? ""}`.toLowerCase().includes(term)) : songs;

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <Option
          selected={value === "template"}
          onSelect={() => onChange("template")}
          icon={<LayoutTemplate className="size-4" />}
          title="Ikut template"
          note={templateSong ? `${templateSong.title}${templateSong.artist ? ` · ${templateSong.artist}` : ""}` : "Template ini tiada lagu"}
        />
        <Option selected={value === "none"} onSelect={() => onChange("none")} icon={<VolumeX className="size-4" />} title="Tanpa lagu" note="Kad dibuka tanpa muzik" />
      </div>

      {songs.length > 0 && (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Atau pilih dari koleksi lagu</p>
            {songs.length > SEARCH_FROM && (
              <label className="flex w-full items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm text-muted focus-within:border-gold-400 sm:w-56">
                <Search className="size-4 shrink-0" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari lagu atau artis" aria-label="Cari lagu" className="w-full bg-transparent text-ink outline-none placeholder:text-muted/70" />
              </label>
            )}
          </div>
          <ul role="radiogroup" aria-label="Koleksi lagu" className="max-h-96 divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-white">
            {list.map((s) => {
              const on = value === s.id;
              const isPlaying = playing === s.id;
              return (
                <li key={s.id} className={`flex items-center gap-3 px-3 py-2.5 transition ${on ? "bg-gold-50" : "hover:bg-cream"}`}>
                  <button
                    type="button"
                    onClick={() => toggle(s)}
                    aria-label={isPlaying ? `Henti ${s.title}` : `Dengar ${s.title}`}
                    className={`grid size-10 shrink-0 place-items-center rounded-full transition ${isPlaying ? "bg-gold-500 text-white" : "bg-cream text-gold-700 hover:bg-gold-100"}`}
                  >
                    {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
                  </button>
                  <button type="button" role="radio" aria-checked={on} onClick={() => onChange(s.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">{s.title}</span>
                        {isPlaying && <Equalizer />}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {[s.artist, fmtDur(s.durationSec)].filter(Boolean).join(" · ") || "\u00a0"}
                      </span>
                    </span>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition ${on ? "border-gold-600 bg-gold-600 text-white" : "border-line"}`}>
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">Tiada lagu sepadan dengan &ldquo;{q}&rdquo;.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function Option({ selected, onSelect, icon, title, note }: { selected: boolean; onSelect: () => void; icon: React.ReactNode; title: string; note: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${selected ? "border-gold-400 bg-gold-50 ring-4 ring-gold-100" : "border-line bg-white hover:border-gold-300"}`}
    >
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${selected ? "bg-ink text-gold-300" : "bg-cream text-gold-700"}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">{note}</span>
      </span>
      {selected && <Check className="size-4 shrink-0 text-gold-700" strokeWidth={3} />}
    </button>
  );
}

// Animasi bar kecil semasa lagu dimainkan
function Equalizer() {
  return (
    <span aria-hidden className="flex h-3 items-end gap-0.5">
      {[0, 150, 300].map((d) => (
        <span key={d} className="w-0.5 animate-pulse rounded-full bg-gold-600" style={{ height: "100%", animationDelay: `${d}ms`, animationDuration: "700ms" }} />
      ))}
    </span>
  );
}

