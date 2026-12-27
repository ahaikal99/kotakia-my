"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { confirmDialog } from "@/components/ui/dialogs";
import { GALLERY_MAX } from "@/lib/card-slots";
import { removeGalleryPhoto, reorderGallery, uploadGalleryPhoto } from "@/lib/customer-actions";

type Photo = { key: string; url: string };

// Kecilkan gambar di pelayar (sisi panjang maks 1600px, JPEG) supaya cepat dimuat oleh tetamu
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // latar untuk PNG telus
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob && (blob.size < file.size || !/^image\/(jpeg|png|webp)$/.test(file.type)) ? blob : file;
  } catch {
    return file; // pelayan akan menolak format yang tidak disokong
  }
}

export function GalleryManager({ cardId, initial }: { cardId: string; initial: Photo[] }) {
  const [photos, setPhotos] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const left = GALLERY_MAX - photos.length;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, left);
    if (files.length > left) setError(`Hanya ${left} gambar lagi boleh ditambah (maksimum ${GALLERY_MAX}).`);
    for (let i = 0; i < list.length; i++) {
      setBusy(`Memuat naik ${i + 1} / ${list.length}...`);
      const fd = new FormData();
      fd.append("file", await shrink(list[i]), list[i].name);
      const r = await uploadGalleryPhoto(cardId, fd);
      if (!r.ok) {
        setError(r.error);
        break;
      }
      setPhotos((p) => [...p, r.data]);
    }
    setBusy(null);
    if (input.current) input.current.value = "";
  };

  const remove = async (p: Photo, i: number) => {
    if (!(await confirmDialog({ title: "Buang gambar?", message: `Gambar ${i + 1} akan dibuang daripada galeri kad.`, confirmLabel: "Buang", danger: true }))) return;
    setError(null);
    setBusy("Membuang...");
    const r = await removeGalleryPhoto(cardId, p.key);
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setPhotos((ps) => ps.filter((x) => x.key !== p.key));
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[i], next[j]] = [next[j], next[i]];
    const prev = photos;
    setPhotos(next);
    setError(null);
    const r = await reorderGallery(cardId, next.map((p) => p.key));
    if (!r.ok) {
      setPhotos(prev);
      setError(r.error);
    }
  };

  return (
    <div className="space-y-3">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.key} className="group relative aspect-square overflow-hidden rounded-xl bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Gambar galeri ${i + 1}`} className="size-full object-cover" />
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/50 px-1.5 text-[11px] font-semibold text-white">{i + 1}</span>
              <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0 || !!busy} aria-label={`Alih gambar ${i + 1} ke kiri`} className="grid size-7 place-items-center rounded-lg bg-white/90 text-ink shadow disabled:opacity-0">
                    <ChevronLeft className="size-4" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1 || !!busy} aria-label={`Alih gambar ${i + 1} ke kanan`} className="grid size-7 place-items-center rounded-lg bg-white/90 text-ink shadow disabled:opacity-0">
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <button type="button" onClick={() => remove(p, i)} disabled={!!busy} aria-label={`Buang gambar ${i + 1}`} className="grid size-7 place-items-center rounded-lg bg-white/90 text-red-600 shadow disabled:opacity-50">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={!!busy || left <= 0}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line px-4 py-5 text-sm font-semibold text-muted transition hover:border-gold-300 hover:text-ink disabled:opacity-60"
      >
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        {busy ?? (left > 0 ? `Tambah gambar (${photos.length}/${GALLERY_MAX})` : `Had ${GALLERY_MAX} gambar dicapai`)}
      </button>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="text-xs text-muted">JPG, PNG atau WEBP. Gambar dikecilkan secara automatik dan terus dipaparkan pada kad.</p>
    </div>
  );
}
