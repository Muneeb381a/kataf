import { MoneyChart, type Group } from "./MoneyChart";
import { Bar, Empty, PageHead, Stat, card } from "./kit";
import { inputCls } from "./ui";

export type ReportData = {
  month: string;
  monthName: string;
  maxMonth: string;
  net: { text: string; loss: boolean };
  received: string;
  salaries: string;
  other: string;
  chart: Group[];
  spending: { name: string; text: string; share: number }[];
  courses: { name: string; active: number; admitted: number; received: string; share: number; owed: string }[];
  inquiries: { all: number; admitted: number };
  students: { active: number; completed: number; frozen: number; dropped: number };
};

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${card} min-w-0 p-4 md:p-5 ${className}`}>
      <h2 className="mb-3 text-[20px] leading-tight">{title}</h2>
      {children}
    </section>
  );
}

const downloads = [
  ["receipts", "Receipts", "Every fee received in the month"],
  ["expenses", "Expenses", "Salaries and other spending in the month"],
  ["due", "Fee balances", "Who still owes, as of today"],
  ["students", "Students", "The whole register"],
];

export function ReportsView(d: ReportData) {
  const rate = d.inquiries.all ? d.inquiries.admitted / d.inquiries.all : 0;
  const people = Object.values(d.students).reduce((n, v) => n + v, 0);

  return (
    <>
      <PageHead title="Reports" sub={`Accounts and progress for ${d.monthName}`}>
        <form className="flex gap-2">
          <input className={inputCls} type="month" name="month" defaultValue={d.month} max={d.maxMonth} aria-label="Month" />
          <button className="rounded-md bg-olive px-4 text-[15px] font-medium text-white">Show</button>
        </form>
      </PageHead>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`rounded-2xl p-4 text-white ${d.net.loss ? "bg-[linear-gradient(135deg,#7a0000,#c40d10)]" : "bg-[linear-gradient(135deg,#032a08,#0b7a1a)]"}`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-white/75">{d.net.loss ? "Loss" : "Left over"}</p>
          <p className="mt-1 break-words font-serif text-[32px] leading-tight">{d.net.text}</p>
          <p className="mt-1 text-[12.5px] text-white/75">Fees minus salaries and expenses</p>
        </div>
        <Stat label="Fees received" value={d.received} />
        <Stat label="Salaries" value={d.salaries} tone="amber" />
        <Stat label="Other expenses" value={d.other} tone="amber" />
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Panel title="Last 6 months" className="lg:col-span-2">
          <MoneyChart series={[{ name: "Fees received", color: "#15803d" }, { name: "Spent", color: "#d97706" }]} groups={d.chart} />
        </Panel>
        <Panel title="Where the money went">
          {d.spending.length ? (
            <ul className="space-y-3">
              {d.spending.map((x) => (
                <li key={x.name}>
                  <p className="mb-1 flex justify-between text-[14px]">
                    <span className="font-semibold">{x.name}</span>
                    <span className="tabular-nums">{x.text}</span>
                  </p>
                  <Bar value={x.share} tone="amber" />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing spent in this month.</Empty>
          )}
        </Panel>

        <Panel title="By course" className="lg:col-span-2">
          {d.courses.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead className="text-[12px] uppercase tracking-wide text-muted">
                  <tr>
                    <th className="pb-2">Course</th>
                    <th className="pb-2 text-right">Active</th>
                    <th className="pb-2 text-right">New</th>
                    <th className="w-[32%] pb-2 pl-5">Received</th>
                    <th className="pb-2 text-right">Still owed</th>
                  </tr>
                </thead>
                <tbody>
                  {d.courses.map((c) => (
                    <tr key={c.name} className="border-t border-dashed border-line">
                      <td className="py-2.5 font-semibold">{c.name}</td>
                      <td className="py-2.5 text-right tabular-nums">{c.active}</td>
                      <td className="py-2.5 text-right tabular-nums">{c.admitted}</td>
                      <td className="py-2.5 pl-5">
                        <p className="mb-1 tabular-nums">{c.received}</p>
                        <Bar value={c.share} />
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{c.owed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[12px] text-muted">“New” and “Received” are for {d.monthName}; “Still owed” is for all time.</p>
            </div>
          ) : (
            <Empty>No admissions yet.</Empty>
          )}
        </Panel>

        <div className="min-w-0 space-y-4">
          <Panel title="Inquiry to admission">
            <p className="font-serif text-[40px] leading-none text-olive">{d.inquiries.all ? `${Math.round(rate * 100)}%` : "—"}</p>
            <p className="mb-2 mt-1 text-[13.5px] text-muted">
              {d.inquiries.admitted} admitted of {d.inquiries.all} inquiries in {d.monthName}
            </p>
            <Bar value={rate} />
          </Panel>
          <Panel title="Students today">
            <ul className="space-y-2.5">
              {(
                [
                  ["Active", d.students.active, "green"],
                  ["Completed", d.students.completed, "amber"],
                  ["Frozen", d.students.frozen, "grey"],
                  ["Dropped", d.students.dropped, "red"],
                ] as const
              ).map(([name, n, tone]) => (
                <li key={name}>
                  <p className="mb-1 flex justify-between text-[13.5px]">
                    <span>{name}</span>
                    <b className="tabular-nums">{n}</b>
                  </p>
                  <Bar value={people ? n / people : 0} tone={tone} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <h2 className="mb-3 mt-6 text-[20px]">Download for Excel</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {downloads.map(([type, name, about]) => (
          <a key={type} href={`/admin/reports/export?type=${type}&month=${d.month}`} className={`${card} group flex items-start gap-3 p-4 hover:border-olive`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-olive-tint text-[18px] text-olive group-hover:bg-olive group-hover:text-white" aria-hidden="true">↓</span>
            <span>
              <span className="block text-[15px] font-semibold">{name}</span>
              <span className="block text-[12.5px] leading-snug text-muted">{about}</span>
            </span>
          </a>
        ))}
      </div>
    </>
  );
}
