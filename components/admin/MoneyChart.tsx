/** Columns on one shared axis, with a value tooltip on hover or keyboard focus and a table behind it. */
export type Series = { name: string; color: string };
export type Group = { label: string; title: string; values: number[] };

const short = (n: number) => (n >= 100_000 ? `${+(n / 100_000).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));
const full = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

/** A round number at or above the largest value, so gridlines read cleanly. */
function ceiling(max: number) {
  if (max <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(max));
  return ([1, 1.5, 2, 3, 4, 5, 8, 10].find((m) => m * step >= max) ?? 10) * step;
}

export function MoneyChart({ series, groups }: { series: Series[]; groups: Group[] }) {
  const top = ceiling(Math.max(0, ...groups.flatMap((g) => g.values)));
  return (
    <>
      {series.length > 1 && (
        <p className="mb-3 flex gap-4 text-[13px] text-muted">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </p>
      )}
      <div className="flex gap-2">
        <div className="flex h-[200px] w-9 flex-col justify-between text-right text-[11px] leading-none text-muted" aria-hidden="true">
          {[top, top / 2, 0].map((v) => (
            <span key={v}>{short(v)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-[200px]">
            {["top-0", "top-1/2", "bottom-0"].map((at) => (
              <div key={at} className={`absolute inset-x-0 border-t border-line/70 ${at}`} />
            ))}
            <div className="absolute inset-0 flex">
              {groups.map((g, i) => (
                <div key={g.title} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center gap-[2px] rounded-sm px-[2px] hover:bg-ink/[0.04]">
                  {g.values.map((v, j) => (
                    <div key={j} className="w-full max-w-[22px] rounded-t-[4px]" style={{ height: `${(v / top) * 100}%`, minHeight: v > 0 ? 2 : 0, background: series[j].color }} />
                  ))}
                  <div
                    role="tooltip"
                    className={`pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-md border border-line bg-white px-3 py-2 text-[13px] shadow-md group-hover:block group-focus:block ${i < groups.length / 2 ? "left-0" : "right-0"}`}
                  >
                    <p className="font-semibold">{g.title}</p>
                    {g.values.map((v, j) => (
                      <p key={j} className="flex items-center gap-1.5">
                        <i className="h-2 w-2 rounded-sm" style={{ background: series[j].color }} />
                        {series[j].name}: {full(v)}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex text-[11px] text-muted">
            {groups.map((g) => (
              <span key={g.title} className="flex-1 text-center">{g.label}</span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3 text-[13px]">
        <summary className="cursor-pointer text-muted underline underline-offset-4">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              <th className="py-1">Period</th>
              {series.map((s) => (
                <th key={s.name} className="py-1 text-right">{s.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.title} className="border-t border-line/70">
                <td className="py-1">{g.title}</td>
                {g.values.map((v, j) => (
                  <td key={j} className="py-1 text-right tabular-nums">{full(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
