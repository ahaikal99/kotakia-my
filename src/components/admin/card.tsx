export function Card({
  children,
  className = "",
  flush = false,
}: {
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-white ${flush ? "" : "p-6"} ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function LinkText({ children }: { children: React.ReactNode }) {
  return (
    <span className="cursor-pointer text-xs font-semibold text-gold-700 hover:underline">
      {children}
    </span>
  );
}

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
      <div>
        {eyebrow && <div className="mb-1 text-sm text-muted">{eyebrow}</div>}
        <h1 className="font-serif text-4xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "gold" | "ghost" }) {
  const styles = {
    primary: "bg-ink text-white hover:bg-ink-soft",
    outline: "border border-line bg-white hover:border-gold-300",
    gold: "bg-gold-400 text-ink hover:bg-gold-300",
    ghost: "text-muted hover:bg-cream hover:text-ink",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const pillTones = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  stone: "bg-stone-100 text-stone-600",
  gold: "bg-gold-50 text-gold-800",
  blue: "bg-sky-50 text-sky-700",
};
const dotTones = {
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  red: "bg-red-500",
  stone: "bg-stone-400",
  gold: "bg-gold-500",
  blue: "bg-sky-500",
};

export type PillTone = keyof typeof pillTones;

export function Pill({ tone, children, dot = true }: { tone: PillTone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${pillTones[tone]}`}>
      {dot && <span className={`size-1.5 rounded-full ${dotTones[tone]}`} />}
      {children}
    </span>
  );
}

export function SummaryTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 font-serif text-3xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm text-muted focus-within:border-gold-400">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-ink outline-none placeholder:text-muted/70"
      />
    </label>
  );
}

export const selectCls =
  "rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-gold-400";
