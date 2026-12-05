import Link from "next/link";
import { Avatar, Bar, Chip, Disclosure, Empty, PageHead, Stat, card } from "./kit";
import { inputCls } from "./ui";

export type Person = { id: number; name: string; job: string; phone: string | null; active: boolean; salary: string; paid: string; left: string | null; share: number; pay?: React.ReactNode; edit: React.ReactNode };

export function SalariesView({ month, maxMonth, payroll, paid, left, people, add }: { month: string; maxMonth: string; payroll: string; paid: string; left: string; people: Person[]; add: React.ReactNode }) {
  return (
    <>
      <PageHead title="Salaries" sub="To correct a wrong payment, cancel it under Expenses.">
        <form className="flex gap-2">
          <input className={inputCls} type="month" name="month" defaultValue={month} max={maxMonth} aria-label="Month" />
          <button className="rounded-md bg-olive px-4 text-[15px] font-medium text-white">Show</button>
        </form>
      </PageHead>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Monthly payroll" value={payroll} tone="grey" />
        <Stat label={`Paid for ${month}`} value={paid} />
        <Stat label="Still to pay" value={left} tone="red" />
      </div>
      <div className="mb-4">
        <Disclosure title="+ Add a staff member">{add}</Disclosure>
      </div>

      {!people.length && <Empty>No staff yet. Add the first one above.</Empty>}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {people.map((p) => (
          <article key={p.id} className={`${card} min-w-0 p-4 ${p.active ? "" : "opacity-70"}`}>
            <div className="flex items-center gap-3">
              <Avatar name={p.name} tone={p.left ? "amber" : "green"} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-[12.5px] text-muted">{[p.job, p.phone, p.active ? null : "no longer working"].filter(Boolean).join(" · ")}</p>
              </div>
              {p.left ? <Chip tone="red">{p.left} left</Chip> : <Chip tone="green">✓ paid in full</Chip>}
            </div>
            <p className="mb-1 mt-3 flex justify-between text-[13px]">
              <span className="text-muted">Paid {p.paid}</span>
              <b>of {p.salary}</b>
            </p>
            <Bar value={p.share} />
            <div className="mt-3 flex flex-wrap gap-2">
              {p.pay && <Disclosure title="Pay salary">{p.pay}</Disclosure>}
              <Disclosure title="Edit">{p.edit}</Disclosure>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4 text-[13px] text-muted">
        Every payment also appears under <Link href="/admin/expenses" className="link-quiet">Expenses</Link>.
      </p>
    </>
  );
}
