export const inputCls = "w-full rounded-md border border-line bg-white px-3 py-2 text-[15px] text-ink focus:border-olive";
export const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
export const primaryLink = "rounded-md bg-olive px-4 py-2 text-[15px] font-medium text-paper";

export function Input({ label, wide, ...p }: { label: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${wide ? "col-span-full" : ""}`}>
      <span className="mb-1 block text-[13px] font-medium text-muted">{p.required ? `${label} *` : label}</span>
      <input className={inputCls} {...p} />
    </label>
  );
}

export function Select({ label, options, ...p }: { label: string; options: [string | number, string][] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium text-muted">{p.required ? `${label} *` : label}</span>
      <select className={inputCls} {...p}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Title({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[26px] leading-tight">{children}</h1>
      {action}
    </div>
  );
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="mb-5 rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,26,18,0.05)] md:p-5">
      {title && <h2 className="mb-3 font-sans text-[16px] font-semibold tracking-normal">{title}</h2>}
      {children}
    </section>
  );
}

export function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="text-[15px] text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap border-b border-line bg-paper px-3 py-2 text-[12px] font-semibold uppercase tracking-wide text-muted">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="align-top hover:bg-paper/70">
              {r.map((c, j) => (
                <td key={j} className="border-b border-line/70 px-3 py-2.5">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Area({ label, wide = true, mono, ...p }: { label: string; wide?: boolean; mono?: boolean } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={`block ${wide ? "col-span-full" : ""}`}>
      <span className="mb-1 block text-[13px] font-medium text-muted">{p.required ? `${label} *` : label}</span>
      <textarea rows={4} className={`${inputCls} ${mono ? "font-mono text-[13.5px]" : ""}`} {...p} />
    </label>
  );
}
