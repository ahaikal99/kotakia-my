"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Laptop, LogOut, Save } from "lucide-react";
import { Button } from "./card";
import { ErrorNote, Field, inputCls } from "./modal";
import { PasswordChecklist, PasswordInput } from "./password-input";
import { changeMyPassword, revokeMyOtherSessions, revokeMySession, updateMyProfile } from "@/lib/admin-users-actions";
import { confirmDialog } from "@/components/ui/dialogs";

function Panel({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="border-b border-line px-6 py-5">
        <h2 className="font-serif text-2xl font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      <div className="px-6 py-5">{children}</div>
      {footer && <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
    </section>
  );
}

const Saved = () => (
  <span className="flex items-center gap-1.5 text-sm text-emerald-700">
    <CheckCircle2 className="size-4" /> Disimpan
  </span>
);

export function ProfileForm({
  profile,
}: {
  profile: { name: string; username: string | null; email: string; lastLoginAt: string | null };
}) {
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username ?? "");
  const [email, setEmail] = useState(profile.email);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await updateMyProfile({ name, username, email });
      if (r.ok) setOk(true);
      else setError(r.error);
    });

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Panel
        title="Akaun Saya"
        description={profile.lastLoginAt ? `Log masuk terakhir: ${profile.lastLoginAt}` : undefined}
        footer={
          <>
            {ok && <Saved />}
            <Button type="submit" disabled={pending}>
              <Save className="size-4 text-gold-400" /> {pending ? "Menyimpan..." : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nama penuh">
              <input value={name} onChange={(e) => { setName(e.target.value); setOk(false); }} className={inputCls} />
            </Field>
          </div>
          <Field label="Nama pengguna" hint="Digunakan untuk log masuk">
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value.toLowerCase().replace(/\s/g, "")); setOk(false); }}
              autoCapitalize="none"
              className={`${inputCls} font-mono`}
            />
          </Field>
          <Field label="Emel" hint="Boleh juga digunakan untuk log masuk">
            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setOk(false); }} className={inputCls} />
          </Field>
        </div>
        {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      </Panel>
    </form>
  );
}

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();
  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = () =>
    start(async () => {
      setError(null);
      setOk(false);
      const r = await changeMyPassword({ current, password, confirm });
      if (r.ok) {
        setOk(true);
        setCurrent("");
        setPassword("");
        setConfirm("");
      } else setError(r.error);
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Panel
        title="Tukar Kata Laluan"
        description="Peranti lain akan dilog keluar selepas kata laluan ditukar."
        footer={
          <>
            {ok && <span className="flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 className="size-4" /> Kata laluan ditukar</span>}
            <Button type="submit" disabled={pending || !current || !password || !confirm}>
              {pending ? "Menyimpan..." : "Tukar Kata Laluan"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
            <Field label="Kata laluan semasa">
              <PasswordInput id="current-password" value={current} onChange={setCurrent} autoComplete="current-password" />
            </Field>
          </div>
          <div>
            <Field label="Kata laluan baharu">
              <PasswordInput id="new-password" value={password} onChange={setPassword} />
            </Field>
            <PasswordChecklist value={password} />
          </div>
          <div>
            <Field label="Sahkan kata laluan baharu">
              <PasswordInput id="confirm-password" value={confirm} onChange={setConfirm} />
            </Field>
            {mismatch && <p className="mt-2 text-xs text-red-600">Tidak sepadan dengan kata laluan baharu</p>}
          </div>
        </div>
        {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      </Panel>
    </form>
  );
}

type SessionRow = { ref: string; device: string; createdAt: string; lastSeenAt: string; current: boolean };

export function SessionsList({ sessions }: { sessions: SessionRow[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const others = sessions.filter((s) => !s.current).length;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Ralat");
    });

  return (
    <Panel
      title="Peranti Log Masuk"
      description="Peranti yang sedang log masuk ke akaun anda. Log keluar mana-mana yang anda tidak kenali."
      footer={
        others > 0 ? (
          <Button
            variant="outline"
            disabled={pending}
            onClick={async () => {
              if (await confirmDialog({ title: `Log keluar ${others} peranti lain?`, message: "Peranti ini kekal log masuk.", confirmLabel: "Log keluar", danger: true }))
                run(() => revokeMyOtherSessions());
            }}
          >
            <LogOut className="size-4" /> Log keluar semua peranti lain
          </Button>
        ) : undefined
      }
    >
      <ul className={`divide-y divide-line ${pending ? "opacity-60" : ""}`}>
        {sessions.map((s) => (
          <li key={s.ref} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
            <span className="flex size-10 items-center justify-center rounded-xl bg-cream text-gold-700">
              <Laptop className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {s.device}
                {s.current && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">Peranti ini</span>}
              </p>
              <p className="text-xs text-muted">Log masuk {s.createdAt} · aktif terakhir {s.lastSeenAt}</p>
            </div>
            <Button
              variant="ghost"
              disabled={pending}
              onClick={async () => {
                if (await confirmDialog({ title: s.current ? "Log keluar dari peranti ini?" : `Log keluar ${s.device}?`, confirmLabel: "Log keluar", danger: true }))
                  run(() => revokeMySession(s.ref));
              }}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              Log keluar
            </Button>
          </li>
        ))}
      </ul>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
    </Panel>
  );
}
