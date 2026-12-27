"use client";

import { useState } from "react";

// Suis paparan sahaja: tukar keadaan di skrin, belum disimpan ke database
export function Toggle({ defaultOn, label }: { defaultOn: boolean; label: string }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => setOn(!on)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        on ? "bg-gold-500" : "bg-stone-300"
      }`}
    >
      <span
        className={`inline-block size-5 rounded-full bg-white shadow transition ${on ? "translate-x-5.5" : "translate-x-0.5"}`}
      />
    </button>
  );
}
