"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { Switch } from "./switch";
import { deleteCategory, moveCategory, saveCategory, setCategoryActive } from "@/lib/library-actions";
import type { ActionResult } from "@/lib/template-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  total: number;
  published: number;
};

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<ActionResult>) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };

  return (
    <section className={`rounded-2xl border border-line bg-white ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">{categories.length}</span> kategori ·{" "}
          {categories.filter((c) => c.isActive).length} aktif
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4 text-gold-400" /> Kategori Baru
        </Button>
      </div>
      {error && (
        <div className="px-6 pb-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      {categories.length === 0 ? (
        <p className="border-t border-line px-6 py-16 text-center text-sm text-muted">Belum ada kategori.</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {categories.map((c, i) => (
            <li key={c.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6 ${c.isActive ? "" : "bg-cream/40"}`}>
              <div className="flex flex-col">
                <button type="button" aria-label="Naik" disabled={i === 0} onClick={() => run(() => moveCategory(c.id, "up"))} className="rounded p-0.5 text-muted hover:bg-cream hover:text-ink disabled:opacity-25">
                  <ChevronUp className="size-4" />
                </button>
                <button type="button" aria-label="Turun" disabled={i === categories.length - 1} onClick={() => run(() => moveCategory(c.id, "down"))} className="rounded p-0.5 text-muted hover:bg-cream hover:text-ink disabled:opacity-25">
                  <ChevronDown className="size-4" />
                </button>
              </div>

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gold-50 font-serif text-xl font-semibold text-gold-800">
                {c.name.charAt(0)}
              </span>

              <div className="min-w-0 flex-1 basis-[calc(100%-6rem)] sm:basis-0">
                <div className="flex flex-wrap items-center gap-x-2">
                  <p className={`font-semibold ${c.isActive ? "" : "text-muted"}`}>{c.name}</p>
                  <span className="font-mono text-[11px] text-muted">/{c.slug}</span>
                  {!c.isActive && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-600">Tersembunyi</span>}
                </div>
                <p className="truncate text-sm text-muted">{c.description || "Tiada penerangan"}</p>
              </div>

              <Link href={`/admin/template?kategori=${c.slug}`} className="ml-auto shrink-0 text-sm hover:text-gold-700 sm:ml-0 sm:text-right">
                <span className="font-semibold tabular-nums">{c.total}</span> template
                <span className="block text-xs text-muted">{c.published} diterbitkan</span>
              </Link>

              <Switch checked={c.isActive} label={`Paparkan ${c.name}`} onChange={(v) => run(() => setCategoryActive(c.id, v))} />

              <div className="flex shrink-0">
                <button type="button" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)} className="rounded-lg p-2 text-muted hover:bg-cream hover:text-ink">
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Padam ${c.name}`}
                  onClick={async () => {
                    const ok = await confirmDialog({
                      title: `Padam kategori "${c.name}"?`,
                      message: c.total ? `${c.total} template dalam kategori ini akan menjadi "Tiada kategori".` : undefined,
                      confirmLabel: "Padam",
                      danger: true,
                    });
                    if (ok) run(() => deleteCategory(c.id));
                  }}
                  className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <CategoryForm category={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const r = await saveCategory(category?.id ?? null, { name, slug, description });
      if (r.ok) onClose();
      else setError(r.error);
    });

  return (
    <Modal
      title={category ? "Edit Kategori" : "Kategori Baru"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Menyimpan..." : "Simpan"}</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Nama kategori">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="cth: Pertunangan" className={inputCls} />
        </Field>
        <Field label="Slug (pautan)" hint="Kosongkan untuk jana automatik dari nama. Guna huruf kecil dan tanda sengkang.">
          <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="pertunangan" className={`${inputCls} font-mono`} />
        </Field>
        <Field label="Penerangan">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={200} placeholder="Ringkasan pendek untuk pelanggan" className={`${inputCls} resize-none`} />
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
