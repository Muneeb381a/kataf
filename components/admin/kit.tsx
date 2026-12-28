import { AlKausarLogo } from "@/components/ui/Logo";
import { site, whatsappDisplay } from "@/lib/config";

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
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold first-letter:uppercase ${tones[tone].chip}`}>{children}</span>;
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

export const Avatar = ({ name, tone = "green", big = false }: { name: string; tone?: Tone; big?: boolean }) => (
  <span className={`grid shrink-0 place-items-center rounded-full font-serif ${big ? "h-16 w-16 text-[28px]" : "h-11 w-11 text-[18px]"} ${tones[tone].chip}`} aria-hidden="true">
    {name.trim().charAt(0).toUpperCase()}
  </span>
);

/** A button-looking <summary> that opens a form below it. */
export function Disclosure({ title, children, open, danger }: { title: string; children: React.ReactNode; open?: boolean; danger?: boolean }) {
  return (
    <details className="group/d open:w-full" open={open}>
      <summary className={`inline-block cursor-pointer rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold group-open/d:text-white ${danger ? "border-brand-red/40 text-brand-red group-open/d:bg-brand-red" : "border-olive/40 text-olive group-open/d:bg-olive"}`}>
        {title}
      </summary>
      <div className="mt-3 rounded-xl border border-dashed border-line bg-paper/60 p-3">{children}</div>
    </details>
  );
}

export const pill = "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[13.5px] font-semibold hover:border-olive hover:text-olive";

/** Pakistani mobile numbers as typed (03xx...) turned into the form wa.me expects. */
export const waNumber = (raw: string) => raw.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92");

/** A numbered part of a long form. */
export function Step({ n, title, hint, children }: { n: number; title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className={`${card} mb-4 overflow-hidden`}>
      <header className="flex items-center gap-3 border-b border-line bg-[linear-gradient(90deg,#eef7ef,#fff)] px-4 py-3 md:px-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-olive font-serif text-[18px] text-white">{n}</span>
        <div>
          <h2 className="text-[19px] leading-tight">{title}</h2>
          <p className="text-[12.5px] text-muted">{hint}</p>
        </div>
      </header>
      <div className="p-4 md:p-5">{children}</div>
    </section>
  );
}

/** The admission form as a sheet of paper, headed like the printed one. */
export function FormSheet({ title, meta, children }: { title: string; meta: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="paper-form mb-6 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,26,18,0.05),0_18px_40px_-28px_rgba(6,90,16,0.5)]">
      <div className="h-2.5 bg-[linear-gradient(90deg,#065a10_70%,#c40d10_70%)]" />
      <div className="px-4 pb-6 pt-5 md:px-8">
        <header className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-center sm:justify-start sm:text-left">
          <AlKausarLogo className="h-24 w-24 shrink-0 md:h-28 md:w-28" />
          <div className="sm:flex-1 sm:text-center">
            <p className="font-serif text-[38px] font-extrabold italic leading-none text-olive md:text-[46px]">Al-Kausar</p>
            <p className="mt-1.5 inline-block rounded-full bg-brand-red px-6 py-0.5 text-[16px] font-bold text-white">Computer Institute</p>
            <p className="mt-2 text-[13px] text-muted">
              WhatsApp <b className="font-semibold text-ink">{whatsappDisplay}</b> · {site.email}
            </p>
          </div>
        </header>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-md bg-olive px-4 py-2 text-white">
          <h2 className="font-sans text-[20px] font-bold uppercase tracking-[0.12em]">{title}</h2>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
            {meta.map(([k, v]) => (
              <span key={k}>
                {k} <b className="ml-1 rounded bg-white px-2 py-0.5 font-semibold text-ink">{v}</b>
              </span>
            ))}
          </p>
        </div>
        {children}
      </div>
      <div className="h-2.5 bg-[linear-gradient(90deg,#c40d10_30%,#065a10_30%)]" />
    </div>
  );
}

/** A numbered part of the paper form: red number, green capitals, a rule across. */
export function FormSection({ n, title, note, children }: { n: number; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center gap-2.5">
        <b className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded bg-brand-red text-[13px] text-white">{n}</b>
        <h3 className="whitespace-nowrap font-sans text-[15px] font-bold uppercase tracking-[0.07em] text-olive">{title}</h3>
        <span className="h-0.5 flex-1 bg-olive/30" aria-hidden="true" />
        {note && <small className="hidden text-[12px] text-muted sm:block">{note}</small>}
      </div>
      {children}
    </section>
  );
}
