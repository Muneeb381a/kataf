import Link from "next/link";
import { Avatar, Bar, Chip, Empty, PageHead, Stat, card, pill } from "./kit";
import { primaryLink } from "./ui";

export type Due = { id: number; studentId: number; name: string; rollNo: string; course: string; status: string; nextDue: string; overdue: string | null; balance: string; paid: number; wa: string };

export function FeesView({ rows, show, tabs, overdue, balance, week }: { rows: Due[]; show: string; tabs: [string, string, number][]; overdue: string; balance: string; week: string }) {
  return (
    <>
      <PageHead title="Fees" sub="Who owes what, and when it is due.">
        <Link href="/admin/fees/day" className={primaryLink}>Day closing →</Link>
      </PageHead>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[linear-gradient(135deg,#7a0000,#c40d10)] p-4 text-white">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-white/75">Overdue now</p>
          <p className="mt-1 break-words font-serif text-[32px] leading-tight">{overdue}</p>
        </div>
        <Stat label="Due in 7 days" value={week} tone="amber" />
        <Stat label="Total still to receive" value={balance} />
      </div>

      <nav className="mb-3 flex flex-wrap gap-2" aria-label="Filter fees">
        {tabs.map(([v, t, n]) => (
          <Link key={v} href={`/admin/fees?show=${v}`} aria-current={show === v ? "page" : undefined} className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold ${show === v ? "border-olive bg-olive text-white" : "border-line bg-white text-muted hover:border-olive"}`}>
            {t} <span className="opacity-70">{n}</span>
          </Link>
        ))}
      </nav>

      {!rows.length ? (
        <Empty>Nothing here.</Empty>
      ) : (
        <ul className={`${card} divide-y divide-dashed divide-line`}>
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
              <Link href={`/admin/students/${r.studentId}`} className="flex min-w-[220px] flex-1 items-center gap-3 hover:text-olive">
                <Avatar name={r.name} tone={r.overdue ? "red" : "green"} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="block truncate text-[12.5px] text-muted">{r.rollNo} · {r.course}{r.status !== "active" ? ` · ${r.status}` : ""}</span>
                </span>
              </Link>
              <div className="w-full sm:w-[170px]">
                <p className="mb-1 text-[12.5px] text-muted">{Math.round(r.paid * 100)}% paid</p>
                <Bar value={r.paid} />
              </div>
              <div className="sm:w-[150px] sm:text-right">
                <p className="font-serif text-[21px] leading-tight">{r.balance}</p>
                <p className="text-[12px] text-muted">next due {r.nextDue}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:w-[290px] sm:justify-end">
                {r.overdue && <Chip tone="red">{r.overdue} overdue</Chip>}
                <a href={r.wa} target="_blank" rel="noreferrer" className={pill}>Remind</a>
                <Link href={`/admin/students/${r.studentId}`} className="rounded-full bg-olive px-4 py-1.5 text-[13.5px] font-semibold text-white">Receive</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
