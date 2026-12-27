"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, Phone, User } from "lucide-react";
import { customerLogin, register, type AuthState } from "@/lib/customer-auth-actions";
import { PasswordChecklist } from "@/components/admin/password-input";

const wrap = (err: boolean) =>
  `flex items-center gap-2.5 rounded-xl border bg-white px-3.5 text-muted transition focus-within:border-gold-400 focus-within:ring-4 focus-within:ring-gold-100 ${
    err ? "border-red-300" : "border-line"
  }`;
const inputCls = "w-full bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted/60";

function Field({ id, label, icon: Icon, err, children, extra }: { id: string; label: string; icon: typeof Mail; err?: boolean; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
        </label>
        {extra}
      </div>
      <div className={wrap(!!err)}>
        <Icon className="size-4 shrink-0" />
        {children}
      </div>
    </div>
  );
}

function PasswordBox({ id, name, autoComplete, value, onChange, err }: { id: string; name: string; autoComplete: string; value?: string; onChange?: (v: string) => void; err?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className={wrap(!!err)}>
      <Lock className="size-4 shrink-0" />
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        required
        placeholder="••••••••"
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className={inputCls}
      />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan kata laluan" : "Tunjuk kata laluan"} className="rounded p-1 hover:text-ink">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-white transition hover:bg-ink-soft disabled:opacity-70"
    >
      {pending ? (
        <>
          <LoaderCircle className="size-4 animate-spin text-gold-400" /> {busy}
        </>
      ) : (
        <>
          {idle} <ArrowRight className="size-4 text-gold-400 transition group-hover:translate-x-0.5" />
        </>
      )}
    </button>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {children}
    </p>
  );
}

export function CustomerLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(customerLogin, {});
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field id="email" label="Emel" icon={Mail} err={!!state.error}>
        <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} autoFocus required defaultValue={state.fields?.email} placeholder="nama@contoh.com" className={inputCls} />
      </Field>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            Kata laluan
          </label>
          <details className="relative text-xs [&_summary::-webkit-details-marker]:hidden">
            <summary className="cursor-pointer list-none font-medium text-gold-700 hover:underline">Lupa kata laluan?</summary>
            <p className="absolute right-0 z-10 mt-2 w-64 rounded-xl border border-line bg-white p-3 text-muted shadow-lg">
              Hubungi kami melalui WhatsApp atau emel di halaman utama, dan kami akan bantu set semula kata laluan anda.
            </p>
          </details>
        </div>
        <PasswordBox id="password" name="password" autoComplete="current-password" err={!!state.error} />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="remember" defaultChecked className="size-4 rounded accent-gold-600" />
        Ingat saya selama 30 hari
      </label>
      {state.error && <Alert>{state.error}</Alert>}
      <Submit pending={pending} idle="Log Masuk" busy="Sedang log masuk…" />
      <p className="text-center text-sm text-muted">
        Belum ada akaun?{" "}
        <Link href="/daftar" className="font-semibold text-gold-700 hover:underline">
          Daftar percuma
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, {});
  const [pw, setPw] = useState("");
  const f = state.fields;
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <Field id="name" label="Nama penuh" icon={User}>
        <input id="name" name="name" autoComplete="name" autoFocus required defaultValue={f?.name} placeholder="Nur Najihah binti Hamid" className={inputCls} />
      </Field>
      <Field id="email" label="Emel" icon={Mail}>
        <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required defaultValue={f?.email} placeholder="nama@contoh.com" className={inputCls} />
      </Field>
      <Field id="phone" label="No. telefon (WhatsApp)" icon={Phone}>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={f?.phone} placeholder="012-345 6789" className={inputCls} />
      </Field>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
          Kata laluan
        </label>
        <PasswordBox id="password" name="password" autoComplete="new-password" value={pw} onChange={setPw} />
        <PasswordChecklist value={pw} />
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-ink">
          Sahkan kata laluan
        </label>
        <PasswordBox id="confirm" name="confirm" autoComplete="new-password" />
      </div>
      <label className="flex items-start gap-2.5 pt-1 text-sm text-muted">
        <input type="checkbox" name="terms" className="mt-0.5 size-4 rounded accent-gold-600" />
        <span>Saya setuju dengan terma perkhidmatan dan dasar privasi Kotakia.</span>
      </label>
      {state.error && <Alert>{state.error}</Alert>}
      <Submit pending={pending} idle="Daftar Akaun" busy="Sedang mendaftar…" />
      <p className="text-center text-sm text-muted">
        Sudah ada akaun?{" "}
        <Link href="/log-masuk" className="font-semibold text-gold-700 hover:underline">
          Log masuk
        </Link>
      </p>
    </form>
  );
}
