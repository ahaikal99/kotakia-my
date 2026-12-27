import { Check } from "lucide-react";

const STEPS = ["Template", "Pakej & pautan", "Bayaran", "Siap"];

// Penunjuk langkah tempahan
export function Steps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol aria-label="Langkah tempahan" className="flex items-center gap-2 overflow-x-auto pb-1 text-sm">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const on = n === current;
        return (
          <li key={s} aria-current={on ? "step" : undefined} className="flex shrink-0 items-center gap-2">
            <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${done ? "bg-emerald-600 text-white" : on ? "bg-ink text-gold-300" : "bg-white text-muted ring-1 ring-line"}`}>
              {done ? <Check className="size-4" /> : n}
            </span>
            <span className={on ? "font-semibold" : "text-muted"}>{s}</span>
            {n < STEPS.length && <span aria-hidden className="mx-1 h-px w-6 bg-line sm:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}
