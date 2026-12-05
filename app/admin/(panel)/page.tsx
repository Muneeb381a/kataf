import Link from "next/link";
import { and, asc, between, count, desc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { MoneyChart } from "@/components/admin/MoneyChart";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { cashflow } from "@/lib/admin/money";
import { lastMonths } from "@/lib/admin/report";
import { rupees, today } from "@/lib/admin/util";

const date = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const daysBefore = (iso: string, n: number) => new Date(Date.parse(iso) - n * 86_400_000).toISOString().slice(0, 10);

function Panel({ title, href, link, children, className = "" }: { title: string; href?: string; link?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,26,18,0.05)] md:p-5 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-sans text-[16px] font-semibold tracking-normal">{title}</h2>
        {href && <Link href={href} className="text-[13px] font-medium text-olive hover:underline">{link} →</Link>}
      </div>
      {children}
    </section>
  );
}

function Row({ href, main, sub, side, tone = "" }: { href: string; main: string; sub: string; side: string; tone?: string }) {
  return (
    <li className="border-t border-line/70 first:border-0">
      <Link href={href} className="flex items-center justify-between gap-3 py-2.5 hover:text-olive">
        <span className="min-w-0">
          <span className="block truncate text-[14.5px] font-medium">{main}</span>
          <span className="block truncate text-[12.5px] text-muted">{sub}</span>
        </span>
        <span className={`shrink-0 text-[14px] font-semibold tabular-nums ${tone}`}>{side}</span>
      </Link>
    </li>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-4 text-[14px] text-muted">{children}</p>;

export default async function Dashboard() {
  const user = await requireUser();
  const admin = user.role === "admin";
  const now = today();
  const { applications: a, students: s, batches: b, courses: c, enrollments: e, receipts: r } = schema;
  const mine = eq(a.instituteId, user.instituteId);
  const waiting = and(mine, lte(a.followUpOn, now), inArray(a.status, ["new", "contacted", "visit"]));
  const paid = and(eq(r.instituteId, user.instituteId), isNull(r.cancelledAt));

  // In small groups: the database connection pool is small.
  const [[fresh], [due], followUps, [active]] = await Promise.all([
    db().select({ n: count() }).from(a).where(and(mine, eq(a.status, "new"))),
    db().select({ n: count() }).from(a).where(waiting),
    db().select().from(a).where(waiting).orderBy(asc(a.followUpOn)).limit(5),
    db().select({ n: count() }).from(s).where(and(eq(s.instituteId, user.instituteId), eq(s.status, "active"))),
  ]);
  const [daily, recent, batches] = await Promise.all([
    db().select({ day: r.paidOn, n: sql<string>`sum(${r.amount})` }).from(r).where(and(paid, between(r.paidOn, daysBefore(now, 13), now))).groupBy(r.paidOn),
    db()
      .select({ id: r.id, number: r.number, amount: r.amount, method: r.method, paidOn: r.paidOn, name: s.name })
      .from(r)
      .innerJoin(e, eq(e.id, r.enrollmentId))
      .innerJoin(s, eq(s.id, e.studentId))
      .where(paid)
      .orderBy(desc(r.id))
      .limit(5),
    db()
      .select({ id: b.id, name: b.name, course: c.name, time: b.time, seats: b.seats, taken: sql<string>`count(${s.id})` })
      .from(b)
      .innerJoin(c, eq(c.id, b.courseId))
      .leftJoin(e, eq(e.batchId, b.id))
      .leftJoin(s, and(eq(s.id, e.studentId), ne(s.status, "dropped")))
      .where(and(eq(b.instituteId, user.instituteId), eq(b.status, "running")))
      .groupBy(b.id, c.name)
      .orderBy(asc(b.name)),
  ]);
  const accounts = await openAccounts(user.instituteId);
  // Income against spending is for the admin only; the office sees its daily collection.
  const flow = admin ? await cashflow(user.instituteId, lastMonths(now.slice(0, 7), 6)) : [];

  const overdue = accounts.filter((x) => x.account.overdue > 0).sort((x, y) => y.account.overdue - x.account.overdue);
  const overdueTotal = overdue.reduce((n, x) => n + x.account.overdue, 0);
  const on = (day: string) => Number(daily.find((d) => d.day === day)?.n ?? 0);
  const yesterday = on(daysBefore(now, 1));

  const tiles = [
    { label: "Collected today", value: rupees(on(now)), note: `Yesterday ${rupees(yesterday)}`, href: "/admin/fees/day" },
    {
      label: "Fee overdue",
      value: rupees(overdueTotal),
      note: overdue.length ? `${overdue.length} ${overdue.length === 1 ? "account" : "accounts"} to follow up` : "Nothing overdue",
      href: "/admin/fees",
      alert: overdueTotal > 0,
    },
    { label: "Active students", value: String(active.n), note: `${batches.length} running ${batches.length === 1 ? "batch" : "batches"}`, href: "/admin/students" },
    { label: "New inquiries", value: String(fresh.n), note: `${due.n} follow-ups due`, href: "/admin/inquiries?status=new", alert: due.n > 0 },
  ];

  return (
    <>
      <h1 className="mb-1 text-[28px] leading-tight">Assalam o alaikum, {user.name.split(" ")[0]}</h1>
      <p className="mb-5 text-[15px] text-muted">Here is where the institute stands today.</p>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(16,26,18,0.05)] hover:border-olive">
            <p className="text-[13px] font-medium text-muted">{t.label}</p>
            <p className="mt-1.5 break-words text-[24px] font-semibold leading-tight md:text-[28px]">{t.value}</p>
            <p className={`mt-1 flex items-center gap-1.5 text-[12.5px] ${t.alert ? "font-medium text-brand-red" : "text-muted"}`}>
              {t.alert && <span aria-hidden="true">●</span>}
              {t.note}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {admin ? (
          <Panel title="Money in and out, last 6 months" href="/admin/reports" link="Reports" className="lg:col-span-2">
            <MoneyChart
              series={[{ name: "Fees received", color: "#15803d" }, { name: "Spent", color: "#d97706" }]}
              groups={[...flow].reverse().map((m) => ({
                label: date(`${m.month}-01`, { month: "short" }),
                title: date(`${m.month}-01`, { month: "long", year: "numeric" }),
                values: [m.received, m.salaries + m.other],
              }))}
            />
          </Panel>
        ) : (
          <Panel title="Fees collected, last 14 days" href="/admin/receipts" link="Receipts" className="lg:col-span-2">
            <MoneyChart
              series={[{ name: "Collected", color: "#15803d" }]}
              groups={Array.from({ length: 14 }, (_, i) => daysBefore(now, 13 - i)).map((d) => ({
                label: date(d, { day: "numeric" }),
                title: date(d, { day: "numeric", month: "long" }),
                values: [on(d)],
              }))}
            />
          </Panel>
        )}

        <Panel title="Highest overdue fees" href="/admin/fees" link="All">
          {overdue.length ? (
            <ul>
              {overdue.slice(0, 5).map((x) => (
                <Row key={x.id} href={`/admin/students/${x.studentId}`} main={x.name} sub={`${x.rollNo} · ${x.course}`} side={rupees(x.account.overdue)} tone="text-brand-red" />
              ))}
            </ul>
          ) : (
            <Empty>No overdue fees.</Empty>
          )}
        </Panel>

        <Panel title="Follow up today" href="/admin/inquiries?status=due" link="All">
          {followUps.length ? (
            <ul>
              {followUps.map((x) => (
                <Row key={x.id} href="/admin/inquiries?status=due" main={x.name} sub={`${x.course} · ${x.phone}`} side={date(x.followUpOn!, { day: "numeric", month: "short" })} />
              ))}
            </ul>
          ) : (
            <Empty>No follow-ups due.</Empty>
          )}
        </Panel>

        <Panel title="Latest receipts" href="/admin/receipts" link="All">
          {recent.length ? (
            <ul>
              {recent.map((x) => (
                <Row key={x.id} href={`/admin/receipts/${x.id}`} main={x.name} sub={`${receiptNo(x.number)} · ${x.method} · ${date(x.paidOn, { day: "numeric", month: "short" })}`} side={rupees(x.amount)} />
              ))}
            </ul>
          ) : (
            <Empty>No receipts yet.</Empty>
          )}
        </Panel>

        <Panel title="Running batches" href="/admin/batches" link="All">
          {batches.length ? (
            <ul className="space-y-3">
              {batches.slice(0, 6).map((x) => (
                <li key={x.id}>
                  <p className="flex justify-between gap-2 text-[14px]">
                    <span className="truncate font-medium">{x.name}</span>
                    <span className="shrink-0 tabular-nums text-muted">{Number(x.taken)}/{x.seats} seats</span>
                  </p>
                  <div className="mt-1 h-2 rounded-full bg-olive-tint">
                    <div className="h-2 rounded-full bg-[#15803d]" style={{ width: `${Math.min((Number(x.taken) / Math.max(x.seats, 1)) * 100, 100)}%` }} />
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-muted">{x.course} · {x.time}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No batch is running.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
