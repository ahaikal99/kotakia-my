"use client";

import { useState } from "react";
import { Eye, EyeOff, Wand2 } from "lucide-react";
import { inputCls } from "./modal";

// Jana kata laluan rawak yang memenuhi polisi (huruf + nombor), tanpa aksara mengelirukan
export function generatePassword(len = 14) {
  const letters = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  const rnd = new Uint32Array(len);
  crypto.getRandomValues(rnd);
  const chars = [...rnd].map((n) => all[n % all.length]);
  chars[0] = letters[rnd[0] % letters.length];
  chars[len - 1] = digits[rnd[len - 1] % digits.length];
  return chars.join("");
}

export function PasswordInput({
  value,
  onChange,
  autoComplete = "new-password",
  placeholder,
  generate,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  placeholder?: string;
  generate?: boolean;
  id?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`${inputCls} pr-10 ${show ? "font-mono" : ""}`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Sembunyikan kata laluan" : "Tunjuk kata laluan"}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted hover:text-ink"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {generate && (
        <button
          type="button"
          onClick={() => {
            onChange(generatePassword());
            setShow(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 text-sm text-muted hover:border-gold-300 hover:text-ink"
        >
          <Wand2 className="size-4" /> Jana
        </button>
      )}
    </div>
  );
}

// Semakan polisi di pelayar (server tetap menyemak semula)
export function passwordIssues(pw: string) {
  return [
    { ok: pw.length >= 8, label: "8 aksara atau lebih" },
    { ok: /[A-Za-z]/.test(pw), label: "Ada huruf" },
    { ok: /[0-9]/.test(pw), label: "Ada nombor" },
  ];
}

export function PasswordChecklist({ value }: { value: string }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {passwordIssues(value).map((r) => (
        <li key={r.label} className={r.ok ? "text-emerald-700" : "text-muted"}>
          {r.ok ? "✓" : "○"} {r.label}
        </li>
      ))}
    </ul>
  );
}
