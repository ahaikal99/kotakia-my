"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Crown, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Button } from "./card";
import { ErrorNote } from "./modal";
import { Switch } from "./switch";
import { deletePackage, duplicatePackage, savePackage, setPackageActive, type PackageInput } from "@/lib/admin-actions";
import type { AdminPackage } from "@/lib/admin-data";
import { rm2 } from "@/lib/payment-labels";
import { confirmDialog } from "@/components/ui/dialogs";

const rm = (c: number) => (c % 100 ? rm2(c) : `RM ${(c / 100).toLocaleString("en-MY")}`);
const durationText = (days: number) => (days % 30 === 0 ? `${days / 30} bulan` : `${days} hari`);

export function PlansManager({ plans }: { plans: AdminPackage[] }) {
  const [editing, setEditing] = useState<AdminPackage | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Senarai Pakej</h2>
          <p className="text-xs text-muted">
            {plans.filter((p) => p.isActive).length} pakej dijual daripada {plans.length}. Perubahan terus dipaparkan di laman utama dan halaman tempahan.
          </p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4 text-gold-400" />
          Tambah Pakej
        </Button>
      </div>
      {error && (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="grid gap-5 pt-3 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((p) => (
          <PlanCard key={p.id} plan={p} onEdit={() => setEditing(p)} onError={setError} />
        ))}
      </div>

      {editing && <PlanDrawer key={editing === "new" ? "new" : editing.id} plan={editing === "new" ? null : editing} nextOrder={plans.length} onClose={() => setEditing(null)} />}
    </section>
  );
}

function PlanCard({ plan, onEdit, onError }: { plan: AdminPackage; onEdit: () => void; onError: (e: string | null) => void }) {
  const [pending, start] = useTransition();
  const dark = plan.featured;
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      onError(null);
      const r = await fn();
      if (!r.ok) onError(r.error ?? "Ralat");
    });

  return (
    <div className={`relative flex flex-col rounded-2xl border p-6 ${dark ? "pattern-diamond border-ink bg-ink text-white" : "border-line bg-white"} ${plan.isActive ? "" : "opacity-60"} ${pending ? "animate-pulse" : ""}`}>
      {plan.featured && (
        <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold-400 px-2.5 py-1 text-[11px] font-semibold text-ink">
          <Star className="size-3 fill-current" />
          Paling Popular
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif text-2xl font-semibold">{plan.name}</h3>
          <p className={`mt-0.5 text-xs ${dark ? "text-white/60" : "text-muted"}`}>{plan.tagline || "Tiada penerangan"}</p>
        </div>
        {!plan.isActive && <span className="whitespace-nowrap rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-stone-600">Tidak dijual</span>}
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="font-serif text-5xl font-semibold">{rm(plan.priceCents)}</span>
        {plan.comparePriceCents != null && <span className={`text-sm line-through ${dark ? "text-white/40" : "text-muted"}`}>{rm(plan.comparePriceCents)}</span>}
      </div>
      <p className={`mt-1 text-xs ${dark ? "text-gold-300" : "text-gold-700"}`}>
        Aktif {durationText(plan.activeDays)} · {plan.maxGuests ? `${plan.maxGuests.toLocaleString("ms-MY")} tetamu` : "tanpa had tetamu"}
      </p>
      <p className={`mt-1 text-xs ${dark ? "text-white/60" : "text-muted"}`}>
        {plan.sold.toLocaleString("ms-MY")} terjual · {rm2(plan.revenue)}
        {plan.premiumTemplates && (
          <span className="ml-2 inline-flex items-center gap-1 font-semibold">
            <Crown className="size-3" /> Template premium
          </span>
        )}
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
        <Switch checked={plan.isActive} disabled={pending} label={`Jual pakej ${plan.name}`} onChange={(v) => run(() => setPackageActive(plan.id, v))} />
        <span className={`text-xs ${dark ? "text-white/60" : "text-muted"}`}>Dijual</span>
        <div className="ml-auto flex gap-1">
          <IconBtn dark={dark} label="Salin" onClick={() => run(() => duplicatePackage(plan.id))}>
            <Copy className="size-4" />
          </IconBtn>
          <IconBtn dark={dark} label="Edit" onClick={onEdit}>
            <Pencil className="size-4" />
          </IconBtn>
          <IconBtn
            dark={dark}
            label="Padam"
            onClick={async () => {
              if (await confirmDialog({ title: `Padam pakej ${plan.name}?`, message: "Pakej akan dibuang dari senarai harga.", confirmLabel: "Padam", danger: true }))
                run(() => deletePackage(plan.id));
            }}
          >
            <Trash2 className="size-4" />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ children, label, dark, onClick }: { children: React.ReactNode; label: string; dark?: boolean; onClick?: () => void }) {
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

// RM (teks) -> sen; kosong -> null
const toCents = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.replace(",", ".")) * 100));
const fromCents = (c: number | null | undefined) => (c == null ? "" : String(c / 100));

function PlanDrawer({ plan, nextOrder, onClose }: { plan: AdminPackage | null; nextOrder: number; onClose: () => void }) {
  const [f, setF] = useState({
    name: plan?.name ?? "",
    tagline: plan?.tagline ?? "",
    price: fromCents(plan?.priceCents),
    compare: fromCents(plan?.comparePriceCents),
    activeDays: String(plan?.activeDays ?? 90),
    maxGuests: plan?.maxGuests == null ? "" : String(plan.maxGuests),
    sortOrder: String(plan?.sortOrder ?? nextOrder),
    premiumTemplates: plan?.premiumTemplates ?? false,
    featured: plan?.featured ?? false,
    isActive: plan?.isActive ?? true,
  });
  const [features, setFeatures] = useState<string[]>(plan?.features.length ? plan.features : [""]);
  const [error, setError] = useState<{ message: string; fields?: Record<string, string> } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const err = (k: string) => error?.fields?.[k];

  const submit = () =>
    start(async () => {
      setError(null);
      const price = toCents(f.price);
      const input: PackageInput = {
        name: f.name,
        tagline: f.tagline,
        priceCents: price ?? NaN,
        comparePriceCents: toCents(f.compare),
        activeDays: Number(f.activeDays),
        maxGuests: f.maxGuests.trim() === "" ? null : Number(f.maxGuests),
        sortOrder: Number(f.sortOrder) || 0,
        premiumTemplates: f.premiumTemplates,
        featured: f.featured,
        isActive: f.isActive,
        features: features.map((x) => x.trim()).filter(Boolean),
      };
      const r = await savePackage(plan?.id ?? null, input);
      if (r.ok) onClose();
      else setError({ message: r.error, fields: r.fields });
    });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={plan ? "Edit pakej" : "Tambah pakej"} className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div>
            <p className="text-xs text-muted">{plan ? "Edit pakej" : "Pakej baru"}</p>
            <h2 className="font-serif text-2xl font-semibold">{plan ? plan.name : "Tambah Pakej"}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-2 text-muted hover:bg-cream">
            <X className="size-5" />
          </button>
        </div>

        <form
          id="plan-form"
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-6 py-6"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Nama pakej" error={err("name")}>
            <input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={40} placeholder="Contoh: Premium" className={input(err("name"))} />
          </Field>
          <Field label="Penerangan ringkas" error={err("tagline")}>
            <input value={f.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={120} placeholder="Contoh: Pilihan popular untuk perkahwinan" className={input(err("tagline"))} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Harga (RM)" error={err("priceCents")}>
              <input type="number" inputMode="decimal" min={0} step="0.01" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="89" className={input(err("priceCents"))} />
            </Field>
            <Field label="Harga asal (RM)" hint="Dicoret. Kosongkan jika tiada" error={err("comparePriceCents")}>
              <input type="number" inputMode="decimal" min={0} step="0.01" value={f.compare} onChange={(e) => set("compare", e.target.value)} placeholder="119" className={input(err("comparePriceCents"))} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tempoh aktif kad (hari)" hint="30 = 1 bulan" error={err("activeDays")}>
              <input type="number" min={1} max={730} value={f.activeDays} onChange={(e) => set("activeDays", e.target.value)} className={input(err("activeDays"))} />
            </Field>
            <Field label="Had tetamu (RSVP)" hint="Kosongkan untuk tanpa had" error={err("maxGuests")}>
              <input type="number" min={1} value={f.maxGuests} onChange={(e) => set("maxGuests", e.target.value)} placeholder="Tanpa had" className={input(err("maxGuests"))} />
            </Field>
          </div>
          <Field label="Susunan paparan" hint="Nombor kecil dipaparkan dahulu" error={err("sortOrder")}>
            <input type="number" min={0} max={999} value={f.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} className={input(err("sortOrder"))} />
          </Field>

          <Field label="Ciri-ciri pakej" hint="Dipaparkan di halaman harga" error={err("features")}>
            <div className="space-y-2">
              {features.map((x, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={x}
                    maxLength={80}
                    aria-label={`Ciri ${i + 1}`}
                    onChange={(e) => setFeatures(features.map((y, j) => (j === i ? e.target.value : y)))}
                    placeholder="Contoh: RSVP sehingga 500 tetamu"
                    className={input()}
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
              {features.length < 12 && (
                <button type="button" onClick={() => setFeatures([...features, ""])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 hover:underline">
                  <Plus className="size-4" />
                  Tambah ciri
                </button>
              )}
            </div>
          </Field>

          <div className="space-y-3 rounded-xl bg-cream p-4">
            {(
              [
                ["premiumTemplates", "Termasuk template premium", "Pelanggan boleh memilih template bertanda Premium"],
                ["featured", "Tandakan \u201cPaling Popular\u201d", "Diserlahkan di halaman harga (satu pakej sahaja)"],
                ["isActive", "Dijual kepada pelanggan", "Matikan untuk sembunyikan dari pelanggan"],
              ] as const
            ).map(([k, label, hint]) => (
              <div key={k} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="text-xs text-muted">{hint}</span>
                </span>
                <Switch checked={f[k]} label={label} onChange={(v) => set(k, v)} />
              </div>
            ))}
          </div>
          {error && <ErrorNote>{error.message}</ErrorNote>}
        </form>

        <div className="flex gap-3 border-t border-line px-6 py-4">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="plan-form" className="flex-1" disabled={pending}>
            {pending ? "Menyimpan..." : plan ? "Simpan Perubahan" : "Cipta Pakej"}
          </Button>
        </div>
      </aside>
    </div>
  );
}

const input = (invalid?: string) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-gold-400 focus:ring-4 focus:ring-gold-100 ${invalid ? "border-red-300 ring-4 ring-red-50" : "border-line"}`;

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
