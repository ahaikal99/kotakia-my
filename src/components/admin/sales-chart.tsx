type Point = { month: string; value: number };

const rm = (n: number) => `RM ${n.toLocaleString("en-MY")}`;

// Carta bar satu siri: jualan bulanan. Hover/fokus pada bar untuk lihat nilai.
export function SalesChart({ data }: { data: Point[] }) {
  const max = 20000;
  const ticks = [0, 5000, 10000, 15000, 20000];

  return (
    <figure>
      <div className="relative h-64 pl-14">
        {/* Garis grid & label paksi */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute inset-x-0 flex items-center"
            style={{ bottom: `${(t / max) * 100}%` }}
          >
            <span className="w-12 pr-2 text-right text-[11px] tabular-nums text-muted">
              {t === 0 ? "0" : `${t / 1000}k`}
            </span>
            <span className={`h-px flex-1 ${t === 0 ? "bg-line" : "bg-line/60"}`} />
          </div>
        ))}

        <div className="relative flex h-full items-end gap-0.5">
          {data.map((d, i) => {
            const last = i === data.length - 1;
            return (
              <div
                key={d.month}
                tabIndex={0}
                className="group relative flex h-full flex-1 items-end justify-center outline-none"
                aria-label={`${d.month}: ${rm(d.value)}`}
              >
                <div
                  className={`w-full max-w-7 rounded-t-[4px] transition ${
                    last ? "bg-gold-600" : "bg-gold-600/45 group-hover:bg-gold-600/70 group-focus:bg-gold-600/70"
                  }`}
                  style={{ height: `${(d.value / max) * 100}%` }}
                />
                <div
                  className={`pointer-events-none absolute z-10 -translate-y-2 ${
                    i >= data.length - 2 ? "right-0" : "left-1/2 -translate-x-1/2"
                  } whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus:opacity-100`}
                  style={{ bottom: `${(d.value / max) * 100}%` }}
                >
                  <span className="text-white/60">{d.month} 2026</span>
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
            {d.month}
          </span>
        ))}
      </div>

      {/* Paparan jadual untuk pembaca skrin */}
      <table className="sr-only">
        <caption>Jualan bulanan 2026</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{d.month}</th>
              <td>{rm(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
