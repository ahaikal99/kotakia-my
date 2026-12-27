"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, LoaderCircle, User } from "lucide-react";
import { login, type LoginState } from "@/lib/auth-actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />

      <div>
        <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-ink">
          Nama pengguna
        </label>
        <div className={wrap(!!state.error)}>
          <User className="size-4" />
          <input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            required
            defaultValue={state.username}
            placeholder="admin"
            className="w-full bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted/60"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
          Kata laluan
        </label>
        <div className={wrap(!!state.error)}>
          <Lock className="size-4" />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="w-full bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted/60"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Sembunyikan kata laluan" : "Tunjuk kata laluan"}
            className="rounded p-1 hover:text-ink"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" name="remember" className="size-4 rounded accent-gold-600" />
        Ingat saya selama 30 hari
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="group flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-white transition hover:bg-ink-soft disabled:opacity-70"
      >
        {pending ? (
          <>
            <LoaderCircle className="size-4 animate-spin text-gold-400" /> Sedang log masuk…
          </>
        ) : (
          <>
            Log Masuk
            <ArrowRight className="size-4 text-gold-400 transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}

const wrap = (err: boolean) =>
  `flex items-center gap-2.5 rounded-xl border bg-white px-3.5 text-muted transition focus-within:border-gold-400 focus-within:ring-4 focus-within:ring-gold-100 ${
    err ? "border-red-300" : "border-line"
  }`;
