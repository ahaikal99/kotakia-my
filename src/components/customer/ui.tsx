import type { LucideIcon } from "lucide-react";

// Komponen paparan khas portal pelanggan (gaya berbeza sedikit daripada panel admin)

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-[0.25em] text-gold-600 uppercase">
            <span aria-hidden className="h-px w-6 bg-gold-400" />
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-4xl leading-tight font-semibold sm:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  gold: "bg-gold-50 text-gold-700 ring-gold-100",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  stone: "bg-stone-100 text-stone-600 ring-stone-200",
  rose: "bg-rose-50 text-rose-600 ring-rose-100",
};

export function StatTile({
  label,
  value,
  note,
  icon: Icon,
  tone = "gold",
}: {
  label: string;
  value: string;
  note?: string;
  icon?: LucideIcon;
  tone?: keyof typeof tones;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgb(28_25_20/0.04)] sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted sm:text-sm">{label}</p>
        {Icon && (
          <span className={`hidden size-9 shrink-0 place-items-center rounded-xl ring-1 sm:grid ${tones[tone]}`}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{value}</p>
      {note && <p className="mt-1 text-[11px] text-muted sm:text-xs">{note}</p>}
    </div>
  );
}
