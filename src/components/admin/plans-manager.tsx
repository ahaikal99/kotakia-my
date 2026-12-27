"use client";

import { useState } from "react";
import { Check, Copy, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Button } from "./card";
import { Toggle } from "./toggle";
import { rm, type Plan } from "@/lib/admin-mock";

export function PlansManager({ plans }: { plans: Plan[] }) {
  const [editing, setEditing] = useState<Plan | "new" | null>(null);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Senarai Pakej</h2>
          <p className="text-xs text-muted">
            {plans.filter((p) => p.active).length} pakej dijual daripada {plans.length}
          </p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4 text-gold-400" />
          Tambah Pakej
        </Button>
      </div>

      <div className="grid gap-5 pt-3 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <PlanCard key={p.id} plan={p} onEdit={() => setEditing(p)} />
        ))}
      </div>

      {editing && (
        <PlanDrawer plan={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function PlanCard({ plan, onEdit }: { plan: Plan; onEdit: () => void }) {
  const dark = plan.featured;
  return (
    <div
      className={`relative flex flex-col rounded-2xl border p-6 ${
        dark ? "pattern-diamond border-ink bg-ink text-white" : "border-line bg-white"
      } ${plan.active ? "" : "opacity-60"}`}
    >
      {plan.featured && (
        <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold-400 px-2.5 py-1 text-[11px] font-semibold text-ink">
          <Star className="size-3 fill-current" />
          Paling Popular
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl font-semibold">{plan.name}</h3>
          <p className={`mt-0.5 text-xs ${dark ? "text-white/60" : "text-muted"}`}>{plan.tagline}</p>
        </div>
        {!plan.active && (
          <span className="whitespace-nowrap rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-600">
            Tidak aktif
          </span>
        )}
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="font-serif text-5xl font-semibold">{rm(plan.price)}</span>
        {plan.comparePrice && (
          <span className={`text-sm line-through ${dark ? "text-white/40" : "text-muted"}`}>
            {rm(plan.comparePrice)}
          </span>
        )}
      </div>
      <p className={`mt-1 text-xs ${dark ? "text-gold-300" : "text-gold-700"}`}>
        {plan.duration} · {plan.sold.toLocaleString("en-MY")} terjual
      </p>

      <ul className="mt-5 flex-1 space-y-2.5 text-sm">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <Check className={`mt-0.5 size-4 shrink-0 ${dark ? "text-gold-400" : "text-gold-600"}`} />
            <span className={dark ? "text-white/80" : ""}>{f}</span>
          </li>
        ))}
      </ul>

      <div className={`mt-6 flex items-center gap-2 border-t pt-4 ${dark ? "border-white/10" : "border-line"}`}>
        <Toggle defaultOn={plan.active} label={`Aktifkan pakej ${plan.name}`} />
        <span className={`text-xs ${dark ? "text-white/60" : "text-muted"}`}>Dijual</span>
        <div className="ml-auto flex gap-1">
          <IconBtn dark={dark} label="Salin">
            <Copy className="size-4" />
          </IconBtn>
          <IconBtn dark={dark} label="Edit" onClick={onEdit}>
            <Pencil className="size-4" />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

function IconBtn({
  children,
  label,
  dark,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  dark?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${dark ? "text-white/70 hover:bg-white/10 hover:text-white" : "text-muted hover:bg-cream hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

// Panel sisi untuk tambah / edit pakej (belum disimpan ke database)
function PlanDrawer({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const [features, setFeatures] = useState<string[]>(plan?.features ?? [""]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div>
            <p className="text-xs text-muted">{plan ? "Edit pakej" : "Pakej baru"}</p>
            <h2 className="font-serif text-2xl font-semibold">{plan ? plan.name : "Tambah Pakej"}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-2 text-muted hover:bg-cream">
            <X className="size-5" />
          </button>
        </div>

        <form className="flex-1 space-y-5 overflow-y-auto px-6 py-6" onSubmit={(e) => e.preventDefault()}>
          <Field label="Nama pakej">
            <input defaultValue={plan?.name} placeholder="cth: Premium" className={input} />
          </Field>
          <Field label="Penerangan ringkas">
            <input defaultValue={plan?.tagline} placeholder="cth: Pilihan popular untuk perkahwinan" className={input} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Harga (RM)">
              <input type="number" defaultValue={plan?.price} placeholder="89" className={input} />
            </Field>
            <Field label="Harga asal (RM)" hint="Dipaparkan dengan garis potong">
              <input type="number" defaultValue={plan?.comparePrice} placeholder="119" className={input} />
            </Field>
          </div>
          <Field label="Tempoh aktif kad">
            <select defaultValue={plan?.duration ?? "Aktif 6 bulan"} className={input}>
              {["Aktif 1 bulan", "Aktif 3 bulan", "Aktif 6 bulan", "Aktif 12 bulan"].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>

          <Field label="Ciri-ciri pakej">
            <div className="space-y-2">
              {features.map((f, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={f}
                    onChange={(e) => setFeatures(features.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder="cth: RSVP sehingga 500 tetamu"
                    className={input}
                  />
                  <button
                    type="button"
                    aria-label="Buang ciri"
                    onClick={() => setFeatures(features.filter((_, j) => j !== i))}
                    className="rounded-xl border border-line px-3 text-muted hover:border-red-200 hover:text-red-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setFeatures([...features, ""])}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 hover:underline"
              >
                <Plus className="size-4" />
                Tambah ciri
              </button>
            </div>
          </Field>

          <div className="space-y-3 rounded-xl bg-cream p-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-medium">Tandakan &ldquo;Paling Popular&rdquo;</span>
                <span className="text-xs text-muted">Pakej ini akan diserlahkan di halaman harga</span>
              </span>
              <Toggle defaultOn={!!plan?.featured} label="Paling popular" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                <span className="block font-medium">Dijual kepada pelanggan</span>
                <span className="text-xs text-muted">Matikan untuk sembunyikan dari pelanggan</span>
              </span>
              <Toggle defaultOn={plan?.active ?? true} label="Dijual" />
            </label>
          </div>
        </form>

        <div className="flex gap-3 border-t border-line px-6 py-4">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Batal
          </Button>
          <Button className="flex-1" onClick={onClose}>
            {plan ? "Simpan Perubahan" : "Cipta Pakej"}
          </Button>
        </div>
      </aside>
    </div>
  );
}

const input =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-gold-400 focus:ring-4 focus:ring-gold-100";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
