"use client";

import { useEffect, useMemo, useState } from "react";
import type { Canvas } from "fabric";
import { X } from "lucide-react";
import { FIELDS, type CanvasSize } from "./constants";
import { detectFields, renderPreview } from "./fabric-utils";

// Pratonton: gantikan {{medan}} dengan data contoh, seperti yang pelanggan akan lihat
export function PreviewModal({ canvas, size, onClose }: { canvas: Canvas; size: CanvasSize; onClose: () => void }) {
  const json = useMemo(() => canvas.toJSON(), [canvas]);
  const used = useMemo(() => detectFields(canvas), [canvas]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(used.map((k) => [k, FIELDS.find((f) => f.key === k)?.sample ?? k])),
  );
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const url = await renderPreview(json, size.width, size.height, values);
      if (!cancelled) setSrc(url);
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [json, size, values]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-full w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex w-80 shrink-0 flex-col border-r border-line">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-serif text-2xl font-semibold">Pratonton</h2>
            <p className="text-xs text-muted">Cuba isi seperti pelanggan. Data ini tidak disimpan.</p>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {used.length === 0 ? (
              <p className="rounded-xl bg-cream p-4 text-sm text-muted">
                Design ini belum ada medan dinamik. Tambah dari tab <b>Medan</b> supaya pelanggan boleh isi maklumat
                sendiri.
              </p>
            ) : (
              used.map((k) => (
                <label key={k} className="block">
                  <span className="mb-1 block text-xs font-medium">{FIELDS.find((f) => f.key === k)?.label ?? k}</span>
                  <input
                    value={values[k] ?? ""}
                    onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                    className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold-400"
                  />
                  <span className="mt-0.5 block font-mono text-[10px] text-gold-700">{`{{${k}}}`}</span>
                </label>
              ))
            )}
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center bg-[#efebe4] p-6">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="Pratonton kad" className="max-h-[78vh] w-auto rounded shadow-xl" />
          ) : (
            <p className="text-sm text-muted">Menjana pratonton...</p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-3 top-3 rounded-lg bg-white/80 p-2 text-muted hover:text-ink">
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}
