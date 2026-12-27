"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { KeyRound, LogOut, MoreHorizontal, Pencil, ShieldCheck, ShieldOff, Trash2, UserPlus } from "lucide-react";
import { Button, Pill } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { PasswordChecklist, PasswordInput } from "./password-input";
import {
  createAdmin,
  deleteAdmin,
  resetAdminPassword,
  revokeAdminSessions,
  setAdminActive,
  updateAdmin,
} from "@/lib/admin-users-actions";
import type { ActionResult } from "@/lib/template-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Admin = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  isActive: boolean;
  isSelf: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  activeSessions: number;
};

export function AdminsManager({ admins }: { admins: Admin[] }) {
  const [form, setForm] = useState<Admin | "new" | null>(null);
  const [resetFor, setResetFor] = useState<Admin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<ActionResult>, success?: string) => {
    setError(null);
    setNotice(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else if (success) setNotice(success);
    });
  };

  return (
    <section className={`rounded-2xl border border-line bg-white ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <h2 className="font-serif text-2xl font-semibold">Senarai Pentadbir</h2>
        <Button onClick={() => setForm("new")}>
          <UserPlus className="size-4 text-gold-400" /> Tambah Pentadbir
        </Button>
      </div>
      {(error || notice) && (
        <div className="px-4 pb-3 sm:px-6">
          {error ? <ErrorNote>{error}</ErrorNote> : <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
        </div>
      )}

      <ul className="divide-y divide-line border-t border-line">
        {admins.map((a) => (
          <li key={a.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 ${a.isActive ? "" : "bg-cream/50"}`}>
            <span
              className={`flex size-11 shrink-0 items-center justify-center rounded-full font-serif text-xl font-semibold ${
                a.isActive ? "bg-gold-100 text-gold-800" : "bg-stone-200 text-stone-500"
              }`}
            >
              {a.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className={`font-semibold ${a.isActive ? "" : "text-muted"}`}>{a.name}</p>
                {a.isSelf && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-300">Anda</span>}
                {a.isActive ? <Pill tone="green">Aktif</Pill> : <Pill tone="stone">Dinyahaktifkan</Pill>}
              </div>
              <p className="truncate text-sm text-muted">
                {a.username ? `@${a.username} · ` : ""}
                {a.email}
              </p>
            </div>
            <div className="text-sm sm:w-48">
              <p className="text-xs text-muted">Log masuk terakhir</p>
              <p className="font-medium">{a.lastLoginAt ?? "Belum pernah"}</p>
            </div>
            <div className="text-sm sm:w-28">
              <p className="text-xs text-muted">Sesi aktif</p>
              <p className="font-medium tabular-nums">{a.activeSessions} peranti</p>
            </div>
            <RowMenu
              admin={a}
              onEdit={() => setForm(a)}
              onReset={() => setResetFor(a)}
              onRevoke={() =>
                run(
                  () => revokeAdminSessions(a.id),
                  a.isSelf ? "Semua peranti lain telah dilog keluar." : `${a.name} telah dilog keluar dari semua peranti.`,
                )
              }
              onToggle={async () => {
                const ok = await confirmDialog(
                  a.isActive
                    ? { title: `Nyahaktifkan ${a.name}?`, message: "Mereka akan dilog keluar serta-merta dan tidak boleh log masuk.", confirmLabel: "Nyahaktifkan", danger: true }
                    : { title: `Aktifkan semula ${a.name}?`, confirmLabel: "Aktifkan" },
                );
                if (ok) run(() => setAdminActive(a.id, !a.isActive));
              }}
              onDelete={async () => {
                if (await confirmDialog({ title: `Padam akaun ${a.name}?`, message: "Akaun dipadam secara kekal. Tindakan ini tidak boleh dibatalkan.", confirmLabel: "Padam", danger: true }))
                  run(() => deleteAdmin(a.id));
              }}
            />
          </li>
        ))}
      </ul>

      {form && <AdminForm admin={form === "new" ? null : form} onClose={() => setForm(null)} />}
      {resetFor && (
        <ResetPassword
          admin={resetFor}
          onClose={() => setResetFor(null)}
          onDone={() => {
            setNotice(`Kata laluan ${resetFor.name} telah ditukar. Mereka perlu log masuk semula.`);
            setResetFor(null);
          }}
        />
      )}
    </section>
  );
}

function RowMenu(props: {
  admin: Admin;
  onEdit: () => void;
  onReset: () => void;
  onRevoke: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { admin: a } = props;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item = (label: string, Icon: typeof Pencil, onClick: () => void, opts: { danger?: boolean; disabled?: string } = {}) => (
    <button
      type="button"
      role="menuitem"
      disabled={!!opts.disabled}
      title={opts.disabled}
      onClick={() => {
        setOpen(false);
        onClick();
      }}
      className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40 ${
        opts.danger ? "text-red-600 hover:bg-red-50" : "hover:bg-cream"
      }`}
    >
      <Icon className="size-4 shrink-0" /> {label}
    </button>
  );

  return (
    <div ref={ref} className="relative ml-auto">
      <button
        type="button"
        aria-label={`Tindakan untuk ${a.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg p-2 text-muted hover:bg-cream hover:text-ink"
      >
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-64 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
          {item("Edit maklumat", Pencil, props.onEdit)}
          {item("Set semula kata laluan", KeyRound, props.onReset, {
            disabled: a.isSelf ? "Tukar kata laluan anda di Tetapan → Keselamatan" : undefined,
          })}
          {item(a.isSelf ? "Log keluar peranti lain" : "Log keluar semua peranti", LogOut, props.onRevoke)}
          <div className="my-1 border-t border-line" />
          {item(a.isActive ? "Nyahaktifkan akaun" : "Aktifkan semula", a.isActive ? ShieldOff : ShieldCheck, props.onToggle, {
            danger: a.isActive,
            disabled: a.isSelf ? "Anda tidak boleh menyahaktifkan akaun sendiri" : undefined,
          })}
          {item("Padam akaun", Trash2, props.onDelete, {
            danger: true,
            disabled: a.isSelf ? "Anda tidak boleh memadam akaun sendiri" : undefined,
          })}
        </div>
      )}
    </div>
  );
}

function AdminForm({ admin, onClose }: { admin: Admin | null; onClose: () => void }) {
  const [name, setName] = useState(admin?.name ?? "");
  const [username, setUsername] = useState(admin?.username ?? "");
  const [email, setEmail] = useState(admin?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const r = admin
        ? await updateAdmin(admin.id, { name, username, email })
        : await createAdmin({ name, username, email, password });
      if (r.ok) onClose();
      else setError(r.error);
    });

  return (
    <Modal
      title={admin ? "Edit Pentadbir" : "Pentadbir Baharu"}
      subtitle={admin ? undefined : "Kongsi nama pengguna & kata laluan dengan mereka secara selamat."}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Menyimpan..." : admin ? "Simpan" : "Cipta Akaun"}</Button>
        </>
      }
    >
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Nama penuh">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama penuh" className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama pengguna" hint="Untuk log masuk. Huruf kecil sahaja.">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
              autoComplete="off"
              autoCapitalize="none"
              placeholder="nama.pengguna"
              className={`${inputCls} font-mono`}
            />
          </Field>
          <Field label="Emel">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@kotakia.my" className={inputCls} />
          </Field>
        </div>
        {!admin && (
          <Field label="Kata laluan sementara">
            <PasswordInput value={password} onChange={setPassword} generate />
            <PasswordChecklist value={password} />
          </Field>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function ResetPassword({ admin, onClose, onDone }: { admin: Admin; onClose: () => void; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = () =>
    start(async () => {
      const r = await resetAdminPassword(admin.id, password);
      if (r.ok) onDone();
      else setError(r.error);
    });
  return (
    <Modal
      title="Set Semula Kata Laluan"
      subtitle={`${admin.name} akan dilog keluar dari semua peranti.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending}>{pending ? "Menyimpan..." : "Tetapkan Kata Laluan"}</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="Kata laluan baharu">
          <PasswordInput value={password} onChange={setPassword} generate />
          <PasswordChecklist value={password} />
        </Field>
        <p className="rounded-xl bg-cream p-3 text-xs text-muted">
          Salin kata laluan ini sebelum menyimpan. Ia tidak akan dipaparkan lagi.
        </p>
        {error && <ErrorNote>{error}</ErrorNote>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
