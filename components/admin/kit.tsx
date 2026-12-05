/** Small building blocks shared by the office's overview pages. */

export const card = "rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,26,18,0.05),0_12px_28px_-20px_rgba(6,90,16,0.35)]";

export const tones = {
  green: { bar: "#15803d", track: "#d7ecd9", edge: "border-t-olive", chip: "bg-olive-tint text-olive-deep" },
  red: { bar: "#c40d10", track: "#fbe3e3", edge: "border-t-brand-red", chip: "bg-[#fbe3e3] text-[#8f0a0c]" },
  amber: { bar: "#d97706", track: "#fdf0dc", edge: "border-t-[#d97706]", chip: "bg-[#fdf0dc] text-[#8a4b00]" },
  grey: { bar: "#7b877b", track: "#e8ece7", edge: "border-t-[#7b877b]", chip: "bg-[#e8ece7] text-[#445044]" },
} as const;
export type Tone = keyof typeof tones;

export function PageHead({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[32px] leading-tight">{title}</h1>
        <p className="text-[15px] text-muted">{sub}</p>
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, value, note, tone = "green" }: { label: string; value: React.ReactNode; note?: string; tone?: Tone }) {
  return (
    <div className={`${card} border-t-4 p-4 ${tones[tone].edge}`}>
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className="mt-1 break-words font-serif text-[28px] leading-tight">{value}</p>
      {note && <p className="mt-1 text-[12.5px] text-muted">{note}</p>}
    </div>
  );
}

export function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold capitalize ${tones[tone].chip}`}>{children}</span>;
}

export function Bar({ value, tone = "green" }: { value: number; tone?: Tone }) {
  return (
    <div className="h-2 overflow-hidden rounded-full" style={{ background: tones[tone].track }}>
      <div className="h-full rounded-full" style={{ width: `${Math.round(Math.min(Math.max(value, 0), 1) * 100)}%`, background: tones[tone].bar }} />
    </div>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[14px] text-muted">{children}</p>
);
