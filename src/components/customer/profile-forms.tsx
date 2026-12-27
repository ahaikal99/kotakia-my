"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { Card, CardHeader } from "@/components/admin/card";
import { inputCls } from "@/components/admin/modal";
import { PasswordChecklist, PasswordInput } from "@/components/admin/password-input";
import { changeMyPassword, updateProfile } from "@/lib/customer-actions";

function Status({ error, ok }: { error: string | null; ok: string | null }) {
  if (error) return <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (ok)
    return (
      <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <CheckCircle2 className="size-4" /> {ok}
      </p>
    );
  return null;
}

function SaveButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-70">
      {pending && <LoaderCircle className="size-4 animate-spin" />} {children}
    </button>
  );
}

export function ProfileForm({ initial }: { initial: { name: string; email: string; phone: string } }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader title="Maklumat peribadi" />
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setOk(null);
          start(async () => {
            const r = await updateProfile(v);
            if (r.ok) setOk("Profil dikemas kini");
            else setError(r.error);
          });
        }}
      >
        {(
          [
            { k: "name", label: "Nama penuh", type: "text", auto: "name" },
            { k: "email", label: "Emel (untuk log masuk)", type: "email", auto: "email" },
            { k: "phone", label: "No. telefon (WhatsApp)", type: "tel", auto: "tel" },
          ] as const
        ).map((f) => (
          <div key={f.k}>
            <label htmlFor={`p-${f.k}`} className="mb-1.5 block text-sm font-medium">
              {f.label}
            </label>
            <input id={`p-${f.k}`} type={f.type} autoComplete={f.auto} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} className={inputCls} />
          </div>
        ))}
        <Status error={error} ok={ok} />
        <SaveButton pending={pending}>Simpan profil</SaveButton>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader title="Tukar kata laluan" subtitle="Peranti lain akan dilog keluar selepas kata laluan ditukar" />
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          setOk(null);
          if (next !== confirm) {
            setError("Pengesahan kata laluan tidak sama");
            return;
          }
          start(async () => {
            const r = await changeMyPassword({ current, next });
            if (r.ok) {
              setOk("Kata laluan ditukar");
              setCurrent("");
              setNext("");
              setConfirm("");
            } else setError(r.error);
          });
        }}
      >
        <div>
          <label htmlFor="pw-current" className="mb-1.5 block text-sm font-medium">
            Kata laluan semasa
          </label>
          <PasswordInput id="pw-current" value={current} onChange={setCurrent} autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="pw-new" className="mb-1.5 block text-sm font-medium">
            Kata laluan baharu
          </label>
          <PasswordInput id="pw-new" value={next} onChange={setNext} />
          <PasswordChecklist value={next} />
        </div>
        <div>
          <label htmlFor="pw-confirm" className="mb-1.5 block text-sm font-medium">
            Sahkan kata laluan baharu
          </label>
          <PasswordInput id="pw-confirm" value={confirm} onChange={setConfirm} />
        </div>
        <Status error={error} ok={ok} />
        <SaveButton pending={pending}>Tukar kata laluan</SaveButton>
      </form>
    </Card>
  );
}
