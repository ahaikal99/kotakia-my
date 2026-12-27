"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, HelpCircle, PencilLine } from "lucide-react";

// Popup pengesahan & input berasaskan Promise, ganti window.confirm / window.prompt.
//   if (!(await confirmDialog({ title: "Padam?", danger: true }))) return;
//   const nama = await promptDialog({ title: "Nama halaman", defaultValue: "Utama" });
// <DialogHost /> dipasang sekali dalam layout akar.

type Base = { title: string; message?: React.ReactNode; confirmLabel?: string; cancelLabel?: string };
export type ConfirmOptions = Base & { danger?: boolean };
export type PromptOptions = Base & { label?: string; defaultValue?: string; placeholder?: string; maxLength?: number; required?: boolean };

type Req =
  | { id: number; kind: "confirm"; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { id: number; kind: "prompt"; opts: PromptOptions; resolve: (v: string | null) => void };

let queue: Req[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const current = () => queue[0] ?? null;

function push(req: Req) {
  queue = [...queue, req];
  emit();
}
function settle(id: number) {
  queue = queue.filter((r) => r.id !== id);
  emit();
}

export const confirmDialog = (opts: ConfirmOptions | string) =>
  new Promise<boolean>((resolve) => push({ id: nextId++, kind: "confirm", opts: typeof opts === "string" ? { title: opts } : opts, resolve }));

export const promptDialog = (opts: PromptOptions) => new Promise<string | null>((resolve) => push({ id: nextId++, kind: "prompt", opts, resolve }));

export function DialogHost() {
  const req = useSyncExternalStore(subscribe, current, () => null);
  if (!req) return null;
  return <DialogView key={req.id} req={req} />;
}

function DialogView({ req }: { req: Req }) {
  const isPrompt = req.kind === "prompt";
  const danger = req.kind === "confirm" && !!req.opts.danger;
  const o = req.opts;
  const [value, setValue] = useState(isPrompt ? ((o as PromptOptions).defaultValue ?? "") : "");
  const okRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const empty = isPrompt && (o as PromptOptions).required !== false && !value.trim();

  const close = (ok: boolean) => {
    if (req.kind === "confirm") req.resolve(ok);
    else req.resolve(ok ? value.trim() : null);
    settle(req.id);
  };

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    if (isPrompt) inputRef.current?.select();
    // Tindakan berbahaya: fokus pada Batal supaya Enter tidak terus memadam
    else (danger ? cancelRef : okRef).current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Icon = isPrompt ? PencilLine : danger ? AlertTriangle : HelpCircle;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => close(false)} />
      <form
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        aria-describedby={o.message ? "dlg-msg" : undefined}
        onSubmit={(e) => {
          e.preventDefault();
          if (!empty) close(true);
        }}
        className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex gap-4">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${danger ? "bg-red-50 text-red-600" : "bg-gold-50 text-gold-700"}`}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="dlg-title" className="text-base font-semibold text-ink">
              {o.title}
            </h2>
            {o.message && (
              <div id="dlg-msg" className="mt-1.5 text-sm leading-relaxed text-muted">
                {o.message}
              </div>
            )}
            {isPrompt && (
              <label className="mt-3 block">
                {(o as PromptOptions).label && <span className="mb-1.5 block text-sm font-medium">{(o as PromptOptions).label}</span>}
                <input
                  ref={inputRef}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  maxLength={(o as PromptOptions).maxLength}
                  placeholder={(o as PromptOptions).placeholder}
                  aria-label={(o as PromptOptions).label ?? o.title}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-gold-400 focus:ring-4 focus:ring-gold-100"
                />
              </label>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={() => close(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-cream">
            {o.cancelLabel ?? "Batal"}
          </button>
          <button
            ref={okRef}
            type="submit"
            disabled={empty}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-ink hover:bg-ink-soft"}`}
          >
            {o.confirmLabel ?? (isPrompt ? "Simpan" : "Teruskan")}
          </button>
        </div>
      </form>
    </div>
  );
}
