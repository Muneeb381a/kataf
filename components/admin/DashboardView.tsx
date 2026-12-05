import Link from "next/link";
import { MoneyChart, type Group, type Series } from "./MoneyChart";

export type Item = { key: string | number; href: string; main: string; sub: string; side: string; alert?: boolean };
export type Batch = { id: number; name: string; sub: string; taken: number; seats: number };
export type DashboardData = {
  name: string;
  date: { weekday: string; day: string; month: string };
  today: string;
  yesterday: string;
  fortnight: { title: string; amount: number; text: string }[];
  overdue: { total: string; accounts: number; share: number; items: Item[] };
  students: { active: number; taken: number; seats: number };
  inquiries: { fresh: number; due: number; items: Item[] };
  receipts: Item[];
  batches: Batch[];
  chart: { title: string; href: string; link: string; series: Series[]; groups: Group[] };
};

const card = "rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,26,18,0.05),0_12px_28px_-20px_rgba(6,90,16,0.35)]";

function Panel({ title, href, link, children, className = "" }: { title: string; href: string; link: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${card} p-4 md:p-5 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-[20px] leading-tight">{title}</h2>
        <Link href={href} className="shrink-0 rounded-full bg-olive-tint px-3 py-1 text-[12.5px] font-semibold text-olive hover:bg-olive hover:text-white">{link} →</Link>
      </div>
      {children}
    </section>
  );
}

function List({ items, empty }: { items: Item[]; empty: string }) {
  if (!items.length) return <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[14px] text-muted">{empty}</p>;
  return (
    <ul>
      {items.map((x) => (
        <li key={x.key} className="border-t border-dashed border-line first:border-0">
          <Link href={x.href} className="group flex items-center gap-3 py-2.5">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-serif text-[16px] ${x.alert ? "bg-[#fbe3e3] text-brand-red" : "bg-olive-tint text-olive-deep"}`} aria-hidden="true">
              {x.main.trim().charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14.5px] font-semibold group-hover:text-olive">{x.main}</span>
              <span className="block truncate text-[12.5px] text-muted">{x.sub}</span>
            </span>
            <span className={`shrink-0 text-[14px] font-semibold tabular-nums ${x.alert ? "text-brand-red" : ""}`}>{x.side}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A thin meter with its meaning written under it. */
function Meter({ value, color, track, label }: { value: number; color: string; track: string; label: string }) {
  return (
    <>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full" style={{ background: track }}>
        <div className="h-full rounded-full" style={{ width: `${Math.round(Math.min(Math.max(value, 0), 1) * 100)}%`, background: color }} />
      </div>
      <p className="mt-1.5 text-[12.5px] text-muted">{label}</p>
    </>
  );
}

export function DashboardView(d: DashboardData) {
  const peak = Math.max(1, ...d.fortnight.map((x) => x.amount));
  const filled = d.students.seats ? d.students.taken / d.students.seats : 0;

  return (
    <>
      {/* Today's page: tear-off date, greeting, the day's collection. */}
      <section className="rise relative overflow-hidden rounded-3xl bg-[linear-gradient(120deg,#032a08,#065a10_60%,#0b7a1a)] p-5 text-white md:p-7">
        <svg className="pointer-events-none absolute -right-16 -top-20 h-[340px] w-[340px] text-white/10" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
          {[18, 28, 38, 48].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} strokeWidth="0.7" />
          ))}
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-[76px] shrink-0 -rotate-3 overflow-hidden rounded-xl bg-white text-center text-ink shadow-lg">
              <p className="bg-brand-red py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">{d.date.month}</p>
              <p className="font-serif text-[36px] leading-[1.15]">{d.date.day}</p>
              <p className="pb-1.5 text-[11px] text-muted">{d.date.weekday}</p>
            </div>
            <div>
              <h1 className="text-[26px] leading-tight md:text-[34px]">
                Assalam o alaikum, <em>{d.name}</em>
              </h1>
              <p className="mt-3 text-[13px] uppercase tracking-[0.12em] text-white/70">Collected today</p>
              <p className="font-serif text-[40px] leading-none md:text-[52px]">{d.today}</p>
              <p className="mt-2 text-[13.5px] text-white/75">Yesterday {d.yesterday}</p>
            </div>
          </div>
          <Link href="/admin/fees/day" className="group w-full rounded-2xl sm:max-w-[300px] bg-white/10 p-4 ring-1 ring-white/15 hover:bg-white/15">
            <p className="flex justify-between text-[12.5px] text-white/75">
              <span>Last 14 days</span>
              <span className="font-semibold text-white">Day closing →</span>
            </p>
            <div className="mt-3 flex h-[70px] items-end gap-[3px]">
              {d.fortnight.map((x, i) => (
                <span
                  key={x.title}
                  title={`${x.title}: ${x.text}`}
                  className={`flex-1 rounded-t-[3px] ${i === d.fortnight.length - 1 ? "bg-white" : "bg-wheat/70"}`}
                  style={{ height: x.amount ? `${Math.max((x.amount / peak) * 100, 6)}%` : 2 }}
                />
              ))}
            </div>
          </Link>
        </div>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Link href="/admin/fees" className={`${card} rise border-t-4 border-t-brand-red p-4 transition-transform hover:-translate-y-0.5`} style={{ "--d": "0.05s" } as React.CSSProperties}>
          <p className="text-[13px] font-semibold text-muted">Fee overdue</p>
          <p className="mt-1 break-words font-serif text-[30px] leading-tight">{d.overdue.total}</p>
          <Meter value={d.overdue.share} color="#c40d10" track="#fbe3e3" label={`${d.overdue.accounts} to follow up · ${Math.round(d.overdue.share * 100)}% of all balances`} />
        </Link>
        <Link href="/admin/students" className={`${card} rise border-t-4 border-t-olive p-4 transition-transform hover:-translate-y-0.5`} style={{ "--d": "0.1s" } as React.CSSProperties}>
          <p className="text-[13px] font-semibold text-muted">Active students</p>
          <p className="mt-1 font-serif text-[30px] leading-tight">{d.students.active}</p>
          <Meter value={filled} color="#15803d" track="#d7ecd9" label={d.students.seats ? `${d.students.taken} of ${d.students.seats} batch seats filled` : "No batch is running"} />
        </Link>
        <Link href="/admin/inquiries?status=new" className={`${card} rise border-t-4 border-t-[#d97706] p-4 transition-transform hover:-translate-y-0.5`} style={{ "--d": "0.15s" } as React.CSSProperties}>
          <p className="text-[13px] font-semibold text-muted">New inquiries</p>
          <p className="mt-1 font-serif text-[30px] leading-tight">{d.inquiries.fresh}</p>
          <p className="mt-3 inline-block rounded-full bg-[#fdf0dc] px-3 py-1 text-[12.5px] font-semibold text-[#8a4b00]">{d.inquiries.due} follow-ups due</p>
        </Link>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={d.chart.title} href={d.chart.href} link={d.chart.link} className="lg:col-span-2">
          <MoneyChart series={d.chart.series} groups={d.chart.groups} />
        </Panel>
        <Panel title="Overdue fees" href="/admin/fees" link="All">
          <List items={d.overdue.items} empty="No overdue fees." />
        </Panel>
        <Panel title="Follow up today" href="/admin/inquiries?status=due" link="All">
          <List items={d.inquiries.items} empty="No follow-ups due." />
        </Panel>
        <Panel title="Latest receipts" href="/admin/receipts" link="All">
          <List items={d.receipts} empty="No receipts yet." />
        </Panel>
        <Panel title="Seats" href="/admin/batches" link="Batches">
          {d.batches.length ? (
            <ul className="space-y-3.5">
              {d.batches.map((b) => (
                <li key={b.id}>
                  <p className="flex justify-between gap-2 text-[14px]">
                    <span className="truncate font-semibold">{b.name}</span>
                    <span className="shrink-0 tabular-nums text-muted">{b.taken}/{b.seats}</span>
                  </p>
                  <Meter value={b.taken / Math.max(b.seats, 1)} color="#15803d" track="#d7ecd9" label={b.sub} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[14px] text-muted">No batch is running.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
