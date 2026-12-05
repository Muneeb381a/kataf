import { Bar, Chip, Disclosure, Empty, PageHead, card } from "./kit";
import { inputCls } from "./ui";

export type Spend = { id: number; date: string; day: string; month: string; category: string; payee: string; note: string | null; method: string; by: string; amount: string; cancelled: string | null; cancel?: React.ReactNode };

export function ExpensesView({ month, maxMonth, total, categories, rows, add }: { month: string; maxMonth: string; total: string; categories: { name: string; text: string; share: number }[]; rows: Spend[]; add: React.ReactNode }) {
  return (
    <>
      <PageHead title="Expenses" sub="Everything paid out. A wrong entry is cancelled with a reason, never deleted.">
        <form className="flex gap-2">
          <input className={inputCls} type="month" name="month" defaultValue={month} max={maxMonth} aria-label="Month" />
          <button className="rounded-md bg-olive px-4 text-[15px] font-medium text-white">Show</button>
        </form>
      </PageHead>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <section className={`${card} min-w-0 p-4 md:p-5 lg:col-span-2`}>
          <h2 className="mb-3 text-[20px]">Add an expense</h2>
          {add}
        </section>
        <section className={`${card} min-w-0 p-4 md:p-5`}>
          <p className="text-[13px] font-semibold text-muted">Spent in {month}</p>
          <p className="mb-3 break-words font-serif text-[34px] leading-tight">{total}</p>
          <ul className="space-y-2.5">
            {categories.map((c) => (
              <li key={c.name}>
                <p className="mb-1 flex justify-between text-[13.5px]"><span>{c.name}</span><b className="tabular-nums">{c.text}</b></p>
                <Bar value={c.share} tone="amber" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h2 className="mb-3 mt-6 text-[20px]">Entries</h2>
      {!rows.length ? (
        <Empty>No expenses in this month.</Empty>
      ) : (
        <ul className={`${card} divide-y divide-dashed divide-line`}>
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <time dateTime={r.date} className="w-12 shrink-0 rounded-lg bg-paper py-1 text-center leading-none">
                <span className="block font-serif text-[22px]">{r.day}</span>
                <span className="text-[11px] font-semibold uppercase text-muted">{r.month}</span>
              </time>
              <div className="min-w-[160px] flex-1">
                <p className={`font-semibold ${r.cancelled !== null ? "text-muted line-through" : ""}`}>{r.payee}</p>
                <p className="text-[12.5px] text-muted">{[r.method, `by ${r.by}`, r.note].filter(Boolean).join(" · ")}</p>
                {r.cancelled !== null && <p className="text-[12.5px] text-brand-red">Cancelled: {r.cancelled}</p>}
              </div>
              <Chip tone={r.cancelled !== null ? "grey" : "amber"}>{r.category}</Chip>
              <p className={`ml-auto text-right font-serif text-[20px] sm:ml-0 sm:w-[120px] ${r.cancelled !== null ? "text-muted line-through" : ""}`}>{r.amount}</p>
              {r.cancel && <Disclosure title="Cancel" danger>{r.cancel}</Disclosure>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
