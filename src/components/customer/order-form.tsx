"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, Crown, LoaderCircle, Lock, X } from "lucide-react";
import { checkSlug, createOrder } from "@/lib/order-actions";

type Pkg = {
  id: string;
  name: string;
  tagline: string;
  priceCents: number;
  comparePriceCents: number | null;
  duration: string;
  premiumTemplates: boolean;
  featured: boolean;
  features: string[];
};

const rm = (c: number) => `RM ${(c / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/&/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

export function OrderForm({ templateId, premium, packages, taxPercent }: { templateId: string; premium: boolean; packages: Pkg[]; taxPercent: number }) {
  const router = useRouter();
  const usable = packages.filter((p) => !premium || p.premiumTemplates);
  const [pkgId, setPkgId] = useState(() => (usable.find((p) => p.featured) ?? usable[0])?.id ?? "");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugState, setSlugState] = useState<{ for: string; ok: boolean; msg: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<number | undefined>(undefined);

  const effSlug = slugEdited ? slug : slugify(title);
  const pkg = packages.find((p) => p.id === pkgId);
  const price = useMemo(() => {
    const sub = pkg?.priceCents ?? 0;
    const tax = Math.round((sub * Math.round(taxPercent * 100)) / 10000);
    return { sub, tax, total: sub + tax };
  }, [pkg, taxPercent]);

  // Semak pautan selepas berhenti menaip (debounce)
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (effSlug.length < 3) return;
    timer.current = window.setTimeout(async () => {
      const r = await checkSlug(effSlug);
      setSlugState({ for: effSlug, ok: r.ok && r.data.available, msg: r.ok ? (r.data.available ? "Pautan tersedia" : "Pautan sudah digunakan") : r.error });
    }, 450);
    return () => window.clearTimeout(timer.current);
  }, [effSlug]);
  const slugInfo = effSlug.length < 3 ? null : slugState?.for === effSlug ? slugState : { ok: false, msg: "Menyemak…", checking: true };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await createOrder({ templateId, packageId: pkgId, slug: effSlug, title });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      router.push(`/akaun/pesanan/${r.data.id}/bayar`);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">1. Pilih pakej</legend>
        <div className="grid gap-3">
          {packages.map((p) => {
            const locked = premium && !p.premiumTemplates;
            const on = pkgId === p.id;
            return (
              <label
                key={p.id}
                className={`relative flex gap-4 rounded-2xl border-2 bg-white p-4 transition ${locked ? "cursor-not-allowed opacity-55" : "cursor-pointer"} ${on ? "border-gold-500 ring-4 ring-gold-100" : "border-line hover:border-gold-300"}`}
              >
                <input type="radio" name="pkg" value={p.id} checked={on} disabled={locked} onChange={() => setPkgId(p.id)} className="sr-only" />
                <span aria-hidden className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-gold-600 bg-gold-600" : "border-line"}`}>
                  {on && <span className="size-2 rounded-full bg-white" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{p.name}</span>
                    {p.featured && <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-ink">Popular</span>}
                    {locked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                        <Lock className="size-3" /> Tidak untuk template premium
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted">
                    {p.tagline} · Aktif {p.duration}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                    {p.features.slice(0, 4).map((f) => (
                      <span key={f} className="flex items-center gap-1">
                        <Check className="size-3.5 text-gold-600" /> {f}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-lg font-bold tabular-nums">{rm(p.priceCents)}</span>
                  {p.comparePriceCents && <span className="block text-xs text-muted line-through">{rm(p.comparePriceCents)}</span>}
                </span>
              </label>
            );
          })}
        </div>
        {premium && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <Crown className="size-3.5 text-gold-600" /> Template ini premium dan memerlukan pakej Premium atau lebih tinggi.
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-sm font-semibold">2. Maklumat kad</legend>
        <div>
          <label htmlFor="o-title" className="mb-1.5 block text-sm font-medium">
            Nama majlis
          </label>
          <input
            id="o-title"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="cth: Walimatulurus"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-gold-400 focus:ring-4 focus:ring-gold-100"
          />
        </div>
        <div>
          <label htmlFor="o-slug" className="mb-1.5 block text-sm font-medium">
            Pautan kad
          </label>
          <div className="flex items-center rounded-xl border border-line bg-white focus-within:border-gold-400 focus-within:ring-4 focus-within:ring-gold-100">
            <span className="pl-3.5 text-sm text-muted">kotakia.my/k/</span>
            <input
              id="o-slug"
              value={effSlug}
              maxLength={50}
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(slugify(e.target.value) + (e.target.value.endsWith("-") ? "-" : ""));
              }}
              placeholder="majlis-kami"
              className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 font-mono text-sm outline-none"
            />
          </div>
          {slugInfo && (
            <p className={`mt-1.5 flex items-center gap-1 text-xs ${"checking" in slugInfo ? "text-muted" : slugInfo.ok ? "text-emerald-700" : "text-red-600"}`}>
              {"checking" in slugInfo ? <LoaderCircle className="size-3.5 animate-spin" /> : slugInfo.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
              {slugInfo.msg}
            </p>
          )}
          <p className="mt-1 text-xs text-muted">Pautan tidak boleh ditukar selepas bayaran.</p>
        </div>
      </fieldset>

      <div className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Pakej {pkg?.name}</dt>
            <dd className="tabular-nums">{rm(price.sub)}</dd>
          </div>
          {taxPercent > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted">SST {taxPercent}%</dt>
              <dd className="tabular-nums">{rm(price.tax)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
            <dt>Jumlah</dt>
            <dd className="tabular-nums">{rm(price.total)}</dd>
          </div>
        </dl>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || !pkg || !slugInfo?.ok || title.trim().length < 3}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending && <LoaderCircle className="size-4 animate-spin" />} Teruskan ke pembayaran
        </button>
      </div>
    </form>
  );
}
