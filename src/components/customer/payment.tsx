"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Building2, CheckCircle2, CreditCard, Landmark, LoaderCircle, ShieldCheck, Wallet, XCircle } from "lucide-react";
import { cancelOrder, completeDummyPayment, startPayment } from "@/lib/order-actions";
import { confirmDialog } from "@/components/ui/dialogs";

const METHODS = [
  { id: "fpx", label: "Perbankan dalam talian", desc: "Bayar terus dari akaun bank anda", icon: Building2 },
  { id: "kad", label: "Kad debit / kredit", desc: "Visa atau Mastercard", icon: CreditCard },
  { id: "ewallet", label: "e-Dompet", desc: "Bayar dengan aplikasi dompet digital", icon: Wallet },
  { id: "bank", label: "Pindahan bank", desc: "Pindah sendiri ke akaun kami. Kad aktif selepas bayaran disahkan.", icon: Landmark },
] as const;

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {children}
    </p>
  );
}

// Pilih kaedah bayaran (hanya kaedah yang diaktifkan di Tetapan), kemudian ke gerbang / arahan pindahan
export function PayForm({ orderId, total, initial, methods }: { orderId: string; total: string; initial?: string | null; methods: string[] }) {
  const router = useRouter();
  const list = METHODS.filter((m) => methods.includes(m.id));
  const [method, setMethod] = useState<string>(initial && methods.includes(initial) ? initial : (list[0]?.id ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await startPayment(orderId, method);
          if (!r.ok) setError(r.error);
          else router.push(r.data.next === "bank" ? `/akaun/pesanan/${orderId}?bayaran=pindahan` : `/akaun/pesanan/${orderId}/gerbang`);
        });
      }}
    >
      <fieldset className="space-y-2.5">
        <legend className="mb-2 text-sm font-semibold">Kaedah pembayaran</legend>
        {list.map((m) => {
          const on = method === m.id;
          return (
            <label key={m.id} className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 bg-white p-4 transition ${on ? "border-gold-500 ring-4 ring-gold-100" : "border-line hover:border-gold-300"}`}>
              <input type="radio" name="method" value={m.id} checked={on} onChange={() => setMethod(m.id)} className="sr-only" />
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${on ? "bg-gold-50 text-gold-700" : "bg-cream text-muted"}`}>
                <m.icon className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{m.label}</span>
                <span className="block text-sm text-muted">{m.desc}</span>
              </span>
              <span aria-hidden className={`grid size-5 place-items-center rounded-full border-2 ${on ? "border-gold-600 bg-gold-600" : "border-line"}`}>
                {on && <span className="size-2 rounded-full bg-white" />}
              </span>
            </label>
          );
        })}
      </fieldset>
      {error && <ErrorBox>{error}</ErrorBox>}
      <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <ShieldCheck className="size-4 text-gold-300" />}{" "}
        {method === "bank" ? `Teruskan dengan pindahan bank (${total})` : `Bayar ${total}`}
      </button>
    </form>
  );
}

// Gerbang simulasi: tiada maklumat bank/kad diminta; hanya pilih keputusan
export function GatewaySim({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const go = (outcome: "success" | "fail" | "cancel") => {
    setBusy(outcome);
    setError(null);
    start(async () => {
      const r = await completeDummyPayment(orderId, outcome);
      if (!r.ok) {
        setError(r.error);
        setBusy(null);
        return;
      }
      if (outcome === "cancel") router.push(`/akaun/pesanan/${orderId}/bayar?batal=1`);
      else router.push(`/akaun/pesanan/${orderId}?bayaran=${r.data.status === "paid" ? "berjaya" : "gagal"}`);
      // Next menyimpan keadaan halaman yang dilawati: reset supaya butang aktif semula jika pelanggan kembali
      setBusy(null);
    });
  };
  return (
    <div className="space-y-3">
      {error && <ErrorBox>{error}</ErrorBox>}
      <button type="button" disabled={!!busy} onClick={() => go("success")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
        {busy === "success" ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Luluskan bayaran
      </button>
      <button type="button" disabled={!!busy} onClick={() => go("fail")} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-3.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
        {busy === "fail" ? <LoaderCircle className="size-4 animate-spin" /> : <XCircle className="size-4" />} Gagalkan bayaran
      </button>
      <button type="button" disabled={!!busy} onClick={() => go("cancel")} className="w-full rounded-xl py-3 text-sm font-semibold text-muted hover:bg-cream disabled:opacity-60">
        Batal & kembali
      </button>
    </div>
  );
}

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          if (
            !(await confirmDialog({
              title: "Batalkan pesanan ini?",
              message: "Pautan kad yang ditempah akan dilepaskan.",
              confirmLabel: "Batalkan pesanan",
              cancelLabel: "Kembali",
              danger: true,
            }))
          )
            return;
          setError(null);
          start(async () => {
            const r = await cancelOrder(orderId);
            if (!r.ok) setError(r.error);
          });
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-muted hover:border-red-200 hover:text-red-600 disabled:opacity-60"
      >
        {pending && <LoaderCircle className="size-4 animate-spin" />} Batalkan pesanan
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft">
      Cetak / simpan PDF
    </button>
  );
}
