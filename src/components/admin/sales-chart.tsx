type Point = { month: string; value: number }; // month: YYYY-MM, value: sen

const MONTHS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const rm = (cents: number) => `RM ${(cents / 100).toLocaleString("en-MY", { maximumFractionDigits: 0 })}`;
const label = (m: string) => MONTHS[Number(m.slice(5, 7)) - 1] ?? m;

// Skala paksi "bulat" (1, 2, 2.5, 5 x 10^n) supaya 4 garis grid mudah dibaca
function niceMax(v: number) {
  if (v <= 0) return 10000; // RM 100
  const raw = v / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  return step * 4;
}
const axis = (cents: number) => {
  const r = cents / 100;
  return r >= 1000 ? `${(r / 1000).toLocaleString("en-MY", { maximumFractionDigits: 1 })}k` : String(Math.round(r));
};

// Carta bar satu siri: hasil bersih bulanan. Hover/fokus pada bar untuk lihat nilai.
export function SalesChart({ data }: { data: Point[] }) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  return (
    <figure>
      <div className="relative h-64 pl-14">
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="w-12 pr-2 text-right text-[11px] tabular-nums text-muted">{axis(t)}</span>
            <span className={`h-px flex-1 ${t === 0 ? "bg-line" : "bg-line/60"}`} />
          </div>
        ))}

        <div className="relative flex h-full items-end gap-0.5">
          {data.map((d, i) => {
            const last = i === data.length - 1;
            const h = Math.max(0, (d.value / max) * 100);
            return (
              <div key={d.month} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none" aria-label={`${label(d.month)} ${d.month.slice(0, 4)}: ${rm(d.value)}`}>
                <div
                  className={`w-full max-w-7 rounded-t-[4px] transition ${last ? "bg-gold-600" : "bg-gold-600/45 group-hover:bg-gold-600/70 group-focus:bg-gold-600/70"}`}
                  style={{ height: `${h}%`, minHeight: d.value > 0 ? 2 : 0 }}
                />
                <div
                  className={`pointer-events-none absolute z-10 -translate-y-2 ${i >= data.length - 2 ? "right-0" : "left-1/2 -translate-x-1/2"} whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus:opacity-100`}
                  style={{ bottom: `${h}%` }}
                >
                  <span className="text-white/60">
                    {label(d.month)} {d.month.slice(0, 4)}
                  </span>
                  <span className="ml-2 font-semibold tabular-nums">{rm(d.value)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex gap-0.5 pl-14">
        {data.map((d) => (
          <span key={d.month} className="flex-1 text-center text-[11px] text-muted">
            {label(d.month)}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>Hasil bersih bulanan, 12 bulan terakhir</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">
                {label(d.month)} {d.month.slice(0, 4)}
              </th>
              <td>{rm(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
