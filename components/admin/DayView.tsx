import Link from "next/link";
import { Chip, Empty, PageHead, Stat, card, pill } from "./kit";
import { inputCls } from "./ui";

export type DayData = {
  day: string;
  maxDay: string;
  total: string;
  methods: [string, string][];
  collectors: [string, string][];
  cash: string;
  paidOut: string;
  expected: string;
  short: boolean;
  stale: boolean;
  closings: { id: number; text: string; difference: string | null; note: string | null }[];
  form: React.ReactNode;
  slips: { id: number; no: string; name: string; method: string; by: string; amount: string; cancelled: boolean }[];
};

export function DayView(d: DayData) {
  return (
    <>
      <PageHead title="Day closing" sub={`Collected on ${d.day}: ${d.total}`}>
        <form className="flex flex-wrap gap-2">
          <Link href="/admin/fees" className={pill}>← Fees</Link>
          <input className={`${inputCls} !w-auto`} type="date" name="day" defaultValue={d.day} max={d.maxDay} aria-label="Day" />
          <button className="rounded-md bg-olive px-4 text-[15px] font-medium text-white">Show</button>
        </form>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {d.methods.map(([m, amount]) => (
          <Stat key={m} label={m} value={amount} />
        ))}
      </div>
      {d.collectors.length > 0 && <p className="mt-2 text-[13.5px] text-muted">By person: {d.collectors.map(([n, a]) => `${n} ${a}`).join(" · ")}</p>}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className={`${card} min-w-0 p-4 md:p-5`}>
          <h2 className="mb-3 text-[20px]">Cash in the drawer</h2>
          {/* The sum written out as on paper. */}
          <dl className="space-y-1.5 text-[15px]">
            <div className="flex justify-between"><dt>Cash fees received</dt><dd className="tabular-nums">{d.cash}</dd></div>
            <div className="flex justify-between border-b-2 border-ink pb-1.5"><dt>− Cash paid out</dt><dd className="tabular-nums">{d.paidOut}</dd></div>
            <div className="flex items-baseline justify-between">
              <dt className="font-semibold">Should be in drawer</dt>
              <dd className={`font-serif text-[30px] ${d.short ? "text-brand-red" : "text-olive"}`}>{d.expected}</dd>
            </div>
          </dl>
          {d.short && <p className="mt-1 text-[13px] text-brand-red">More was paid out than received: count only today&apos;s cash and explain in the note.</p>}
          {d.closings.map((c) => (
            <p key={c.id} className="mt-2 rounded-lg bg-paper px-3 py-2 text-[13.5px]">
              ✓ {c.text}
              {c.difference && <b className="text-brand-red"> (difference {c.difference})</b>}
              {c.note && <span className="text-muted"> · {c.note}</span>}
            </p>
          ))}
          {d.stale && <p className="mt-2 font-semibold text-brand-red">● Cash entries changed after closing. Count again.</p>}
          <div className="mt-4 border-t border-dashed border-line pt-4">{d.form}</div>
        </section>

        <section className={`${card} min-w-0 p-4 md:p-5`}>
          <h2 className="mb-2 text-[20px]">Receipts of the day</h2>
          {!d.slips.length ? (
            <Empty>No receipts on this day.</Empty>
          ) : (
            <ul className="divide-y divide-dashed divide-line">
              {d.slips.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/receipts/${s.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-olive">
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-semibold">{s.name}</span>
                      <span className="block truncate text-[12.5px] text-muted">{s.no} · {s.method} · {s.by}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 font-semibold tabular-nums">
                      {s.cancelled && <Chip tone="red">cancelled</Chip>}
                      <span className={s.cancelled ? "text-muted line-through" : ""}>{s.amount}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
