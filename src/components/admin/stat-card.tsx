import { TrendingDown, TrendingUp } from "lucide-react";

// change: peratus berbanding tempoh lepas; null = tiada data perbandingan
export function StatCard({ label, value, change, note }: { label: string; value: string; change: number | null; note: string }) {
  const up = (change ?? 0) >= 0;
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-serif text-4xl font-semibold tracking-tight">{value}</p>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        {change !== null && (
          <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold ${up ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
            {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {up ? "+" : ""}
            {change}%
          </span>
        )}
        {note}
      </p>
    </div>
  );
}
