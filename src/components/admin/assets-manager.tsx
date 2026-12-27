"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Copy, ImageUp, Trash2, UploadCloud } from "lucide-react";
import { Button, SearchBox, selectCls } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { deleteAsset, updateAsset, uploadAsset } from "@/lib/library-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Kind = "hiasan" | "latar" | "bingkai" | "ikon" | "foto";
type Asset = {
  id: string;
  name: string;
  kind: Kind;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  usage: number;
};

const fmtSize = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

// Baca dimensi gambar di browser sebelum muat naik
function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export function AssetsManager({ assets, kinds }: { assets: Asset[]; kinds: { key: Kind; label: string }[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [uploadKind, setUploadKind] = useState<Kind>("hiasan");
  const [query, setQuery] = useState("");
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [selected, setSelected] = useState<Asset | null>(null);

  const label = (k: Kind) => kinds.find((x) => x.key === k)?.label ?? k;
  const q = query.trim().toLowerCase();
  const list = assets.filter((a) => (kind === "all" || a.kind === kind) && (!q || a.name.toLowerCase().includes(q)));

  const upload = async (files: FileList | File[]) => {
    const arr = [...files];
    if (!arr.length) return;
    setErrors([]);
    setProgress({ done: 0, total: arr.length });
    const errs: string[] = [];
    for (const [i, file] of arr.entries()) {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("kind", uploadKind);
      const size = file.type.startsWith("image/") ? await imageSize(file) : null;
      if (size) {
        fd.set("width", String(size.width));
        fd.set("height", String(size.height));
      }
      const r = await uploadAsset(fd);
      if (!r.ok) errs.push(r.error);
      setProgress({ done: i + 1, total: arr.length });
    }
    setErrors(errs);
    setProgress(null);
  };

  return (
    <div className="space-y-4">
      {/* Kawasan muat naik */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload(e.dataTransfer.files);
        }}
        className={`flex flex-wrap items-center gap-5 rounded-2xl border-2 border-dashed p-6 transition ${
          drag ? "border-gold-400 bg-gold-50" : "border-line bg-white"
        }`}
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-gold-50 text-gold-700">
          <UploadCloud className="size-7" />
        </span>
        <div className="min-w-60 flex-1">
          <p className="font-semibold">{progress ? `Memuat naik ${progress.done} / ${progress.total}...` : "Seret & lepas gambar di sini"}</p>
          <p className="text-sm text-muted">PNG, JPG, WEBP, SVG atau GIF · maksimum 5MB setiap fail · boleh pilih banyak fail</p>
          {progress && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
              <div className="h-full rounded-full bg-gold-600 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Simpan sebagai</span>
          <select value={uploadKind} onChange={(e) => setUploadKind(e.target.value as Kind)} className={selectCls}>
            {kinds.map((k) => (
              <option key={k.key} value={k.key}>{k.label}</option>
            ))}
          </select>
        </label>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
          hidden
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
        <Button onClick={() => inputRef.current?.click()} disabled={!!progress}>
          <ImageUp className="size-4 text-gold-400" /> Pilih Fail
        </Button>
      </div>
      {errors.length > 0 && <ErrorNote>{errors.join(" · ")}</ErrorNote>}

      {/* Tapisan */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1 text-sm">
          {([["all", "Semua"], ...kinds.map((k) => [k.key, k.label])] as [string, string][]).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k as "all" | Kind)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${kind === k ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"}`}
            >
              {l} <span className="opacity-60">{k === "all" ? assets.length : assets.filter((a) => a.kind === k).length}</span>
            </button>
          ))}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Cari nama aset" />
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center">
          <p className="font-medium">{assets.length ? "Tiada aset ditemui" : "Pustaka masih kosong"}</p>
          <p className="mt-1 text-sm text-muted">
            {assets.length ? "Cuba tukar tapisan atau kata carian." : "Muat naik hiasan, bingkai atau latar untuk digunakan dalam editor."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {list.map((a) => (
            <button key={a.id} type="button" onClick={() => setSelected(a)} className="group overflow-hidden rounded-2xl border border-line bg-white text-left transition hover:border-gold-300">
              <div className="checker flex aspect-square items-center justify-center p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.url} alt={a.name} loading="lazy" className="max-h-full max-w-full object-contain transition group-hover:scale-105" />
              </div>
              <div className="border-t border-line p-3">
                <p className="truncate text-sm font-medium">{a.name}</p>
                <p className="mt-0.5 flex justify-between gap-2 text-[11px] text-muted">
                  <span>{label(a.kind)}</span>
                  <span>{a.usage > 0 ? `${a.usage} template` : fmtSize(a.sizeBytes)}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && <AssetDetail asset={selected} kinds={kinds} onClose={() => setSelected(null)} />}
    </div>
  );
}

function AssetDetail({ asset: a, kinds, onClose }: { asset: Asset; kinds: { key: Kind; label: string }[]; onClose: () => void }) {
  const [name, setName] = useState(a.name);
  const [kind, setKind] = useState<Kind>(a.kind);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const r = await updateAsset(a.id, { name, kind });
      if (r.ok) onClose();
      else setError(r.error);
    });
  const remove = async () => {
    if (!(await confirmDialog({ title: `Padam "${a.name}"?`, message: "Fail akan dibuang dari storan.", confirmLabel: "Padam", danger: true }))) return;
    start(async () => {
      const r = await deleteAsset(a.id);
      if (r.ok) onClose();
      else setError(r.error);
    });
  };

  return (
    <Modal
      title="Butiran Aset"
      subtitle={`${a.mimeType} · ${fmtSize(a.sizeBytes)}${a.width ? ` · ${a.width} × ${a.height}px` : ""}`}
      onClose={onClose}
      width="max-w-2xl"
      footer={
        <>
          <Button variant="ghost" onClick={remove} disabled={pending} className="mr-auto text-red-600 hover:bg-red-50 hover:text-red-700">
            <Trash2 className="size-4" /> Padam
          </Button>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={save} disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="checker flex aspect-square items-center justify-center rounded-xl p-4 ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.url} alt={a.name} className="max-h-full max-w-full object-contain" />
        </div>
        <div className="space-y-4">
          <Field label="Nama">
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Jenis">
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className={inputCls}>
              {kinds.map((k) => (
                <option key={k.key} value={k.key}>{k.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Pautan fail">
            <div className="flex gap-2">
              <input readOnly value={a.url} className={`${inputCls} font-mono text-xs`} />
              <button
                type="button"
                aria-label="Salin pautan"
                onClick={async () => {
                  await navigator.clipboard.writeText(new URL(a.url, location.origin).href);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="rounded-xl border border-line px-3 text-muted hover:border-gold-300 hover:text-ink"
              >
                {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              </button>
            </div>
          </Field>
          <p className="rounded-xl bg-cream p-3 text-xs text-muted">
            {a.usage > 0 ? `Digunakan dalam ${a.usage} template. Aset ini tidak boleh dipadam selagi digunakan.` : "Belum digunakan dalam mana-mana template."}
          </p>
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </div>
    </Modal>
  );
}
