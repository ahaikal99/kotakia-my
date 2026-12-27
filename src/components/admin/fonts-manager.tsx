"use client";

import { useRef, useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Button, selectCls } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { Switch } from "./switch";
import { googleFontsUrl, uploadedFontFaces } from "@/lib/font-css";
import { addGoogleFont, deleteFont, moveFont, updateFont, uploadFont } from "@/lib/library-actions";
import type { ActionResult } from "@/lib/template-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Font = {
  id: string;
  family: string;
  label: string;
  group: string;
  source: "google" | "upload";
  googleSpec: string | null;
  fileUrl: string | null;
  isActive: boolean;
  usage: number;
};

export function FontsManager({ fonts, groups }: { fonts: Font[]; groups: string[] }) {
  const [sample, setSample] = useState("Walimatulurus Arif & Najihah");
  const [size, setSize] = useState(36);
  const [group, setGroup] = useState("all");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Font | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const css = googleFontsUrl(fonts);
  const faces = uploadedFontFaces(fonts);
  const list = fonts.filter((f) => group === "all" || f.group === group);

  const run = (fn: () => Promise<ActionResult>) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <div className="space-y-4">
      {css && <link rel="stylesheet" href={css} precedence="default" />}
      {faces && <style>{faces}</style>}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4">
        <input
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          placeholder="Taip teks contoh"
          className="min-w-60 flex-1 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm outline-none focus:border-gold-400"
          aria-label="Teks contoh"
        />
        <label className="flex items-center gap-2 text-sm text-muted">
          Saiz
          <input type="range" min={16} max={72} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-28 accent-gold-600" />
          <span className="w-8 tabular-nums">{size}</span>
        </label>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={selectCls}>
          <option value="all">Semua kumpulan</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <Button onClick={() => setAdding(true)}>
          <Plus className="size-4 text-gold-400" /> Tambah Font
        </Button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}

      <ul className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white ${pending ? "opacity-70" : ""}`}>
        {list.map((f) => {
          const i = fonts.indexOf(f);
          return (
            <li key={f.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 ${f.isActive ? "" : "bg-cream/40"}`}>
              {group === "all" && (
                <div className="flex flex-col">
                  <button type="button" aria-label="Naik" disabled={i === 0} onClick={() => run(() => moveFont(f.id, "up"))} className="rounded p-0.5 text-muted hover:bg-cream disabled:opacity-25">
                    <ChevronUp className="size-4" />
                  </button>
                  <button type="button" aria-label="Turun" disabled={i === fonts.length - 1} onClick={() => run(() => moveFont(f.id, "down"))} className="rounded p-0.5 text-muted hover:bg-cream disabled:opacity-25">
                    <ChevronDown className="size-4" />
                  </button>
                </div>
              )}
              <div className="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-0">
                <p className={`truncate leading-tight ${f.isActive ? "" : "text-muted"}`} style={{ fontFamily: `"${f.family}"`, fontSize: size }}>
                  {sample || f.family}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-medium text-ink">{f.label}</span>
                  <span>·</span>
                  <span>{f.group}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${f.source === "google" ? "bg-sky-50 text-sky-700" : "bg-gold-50 text-gold-800"}`}>
                    {f.source === "google" ? "Google Fonts" : "Muat naik"}
                  </span>
                  {f.usage > 0 && <span>· {f.usage} template</span>}
                  {!f.isActive && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-600">Tidak aktif</span>}
                </div>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-1">
              <Switch checked={f.isActive} label={`Aktifkan ${f.label}`} onChange={(v) => run(() => updateFont(f.id, { isActive: v }))} />
                <button type="button" aria-label={`Edit ${f.label}`} onClick={() => setEditing(f)} className="rounded-lg p-2 text-muted hover:bg-cream hover:text-ink">
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Padam ${f.label}`}
                  onClick={async () => {
                    if (await confirmDialog({ title: `Padam font "${f.label}"?`, message: "Teks yang menggunakan font ini akan guna font lalai.", confirmLabel: "Padam", danger: true }))
                      run(() => deleteFont(f.id));
                  }}
                  className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="py-16 text-center text-sm text-muted">Tiada font dalam kumpulan ini.</li>}
      </ul>
      <p className="text-xs text-muted">
        Font yang digunakan dalam template tidak boleh dipadam. Nyahaktifkan untuk sembunyikan dari editor; template sedia ada tetap dipaparkan dengan betul.
      </p>

      {adding && <AddFont groups={groups} onClose={() => setAdding(false)} />}
      {editing && <EditFont font={editing} groups={groups} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddFont({ groups, onClose }: { groups: string[]; onClose: () => void }) {
  const [mode, setMode] = useState<"google" | "upload">("google");
  const [family, setFamily] = useState("");
  const [group, setGroup] = useState(groups[0]);
  const [spec, setSpec] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = () =>
    start(async () => {
      let r: ActionResult;
      if (mode === "google") r = await addGoogleFont({ family, group, spec });
      else {
        if (!file) return setError("Pilih fail font");
        const fd = new FormData();
        fd.set("file", file);
        fd.set("family", family);
        fd.set("group", group);
        r = await uploadFont(fd);
      }
      if (r.ok) onClose();
      else setError(r.error);
    });

  return (
    <Modal
      title="Tambah Font"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending}>{pending ? (mode === "google" ? "Menyemak..." : "Memuat naik...") : "Tambah"}</Button>
        </>
      }
    >
      <div className="mb-5 grid grid-cols-2 rounded-xl border border-line p-1 text-sm">
        {(["google", "upload"] as const).map((m) => (
          <button key={m} type="button" onClick={() => { setMode(m); setError(null); }} className={`rounded-lg py-2 ${mode === m ? "bg-ink font-medium text-white" : "text-muted"}`}>
            {m === "google" ? "Google Fonts" : "Muat naik fail"}
          </button>
        ))}
      </div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {mode === "upload" && (
          <Field label="Fail font" hint="WOFF2 (disyorkan), WOFF, TTF atau OTF · maksimum 3MB. Pastikan anda ada lesen untuk guna font ini.">
            <input ref={fileRef} type="file" accept=".woff2,.woff,.ttf,.otf" hidden onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              if (f && !family) setFamily(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/[^A-Za-z0-9 ]/g, "").trim());
            }} />
            <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-line px-4 py-4 text-left text-sm hover:border-gold-300">
              <Upload className="size-5 text-gold-600" />
              {file ? <span className="font-medium">{file.name}</span> : <span className="text-muted">Pilih fail font</span>}
            </button>
          </Field>
        )}
        <Field
          label="Nama font"
          hint={mode === "google" ? "Eja tepat seperti di fonts.google.com, cth: Cinzel, Pinyon Script, Noto Naskh Arabic" : "Nama ini akan dipaparkan dan disimpan dalam design"}
        >
          <input autoFocus value={family} onChange={(e) => setFamily(e.target.value)} placeholder={mode === "google" ? "Cinzel" : "Nama font saya"} className={inputCls} />
        </Field>
        <Field label="Kumpulan">
          <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls}>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </Field>
        {mode === "google" && (
          <Field label="Variasi (pilihan)" hint="Kosongkan untuk berat biasa sahaja. Contoh: wght@400;700 atau ital,wght@0,400;1,400">
            <input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="wght@400;700" className={`${inputCls} font-mono`} />
          </Field>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function EditFont({ font, groups, onClose }: { font: Font; groups: string[]; onClose: () => void }) {
  const [label, setLabel] = useState(font.label);
  const [group, setGroup] = useState(font.group);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () =>
    start(async () => {
      const r = await updateFont(font.id, { label, group });
      if (r.ok) onClose();
      else setError(r.error);
    });
  return (
    <Modal
      title="Edit Font"
      subtitle={`Nama sebenar: ${font.family}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <p className="rounded-xl bg-cream px-4 py-3 text-2xl" style={{ fontFamily: `"${font.family}"` }}>{font.family}</p>
        <Field label="Label dalam editor" hint="Nama sebenar font tidak berubah supaya template sedia ada tidak rosak">
          <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Kumpulan">
          <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls}>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
