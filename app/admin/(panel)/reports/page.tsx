import { count, eq, sql } from "drizzle-orm";
import { ReportsView } from "@/components/admin/ReportsView";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { cashflow } from "@/lib/admin/money";
import { lastMonths, monthOr, monthRange } from "@/lib/admin/report";
import { rupees, today } from "@/lib/admin/util";

export default async function Reports({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser("admin");
  const month = monthOr((await searchParams).month, today().slice(0, 7));
  const { from, to } = monthRange(month);
  const { applications: a, students: s, enrollments: e, courses: c, receipts: r } = schema;

  const flow = await cashflow(user.instituteId, lastMonths(month, 6));
  const now = flow[0];
  const [[inquiries], statuses, courses, income, open] = await Promise.all([
    db()
      .select({ all: count(), admitted: sql<string>`count(*) filter (where ${a.studentId} is not null or ${a.status} = 'admitted')` })
      .from(a)
      .where(sql`${a.instituteId} = ${user.instituteId} and to_char(${a.createdAt} at time zone 'Asia/Karachi', 'YYYY-MM') = ${month}`),
    db().select({ status: s.status, n: count() }).from(s).where(eq(s.instituteId, user.instituteId)).groupBy(s.status),
    db()
      .select({
        id: c.id,
        name: c.name,
        active: sql<string>`count(*) filter (where ${s.status} = 'active')`,
        admitted: sql<string>`count(*) filter (where ${e.admittedOn} between ${from} and ${to})`,
      })
      .from(e)
      .innerJoin(c, eq(c.id, e.courseId))
      .innerJoin(s, eq(s.id, e.studentId))
      .where(eq(e.instituteId, user.instituteId))
      .groupBy(c.id, c.name),
    db()
      .select({ id: e.courseId, n: sql<string>`sum(${r.amount})` })
      .from(r)
      .innerJoin(e, eq(e.id, r.enrollmentId))
      .where(sql`${r.instituteId} = ${user.instituteId} and ${r.cancelledAt} is null and ${r.paidOn} between ${from} and ${to}`)
      .groupBy(e.courseId),
    openAccounts(user.instituteId),
  ]);
  const owed = (name: string) => open.filter((x) => x.course === name).reduce((n, x) => n + x.account.balance, 0);
  const status = (v: string) => statuses.find((x) => x.status === v)?.n ?? 0;
  const received = (courseId: number) => Number(income.find((i) => i.id === courseId)?.n ?? 0);
  const name = (m: string, o: Intl.DateTimeFormatOptions) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
  const best = Math.max(1, ...courses.map((x) => received(x.id)));
  const spent = now.salaries + now.other;

  return (
    <ReportsView
      month={month}
      monthName={name(month, { month: "long", year: "numeric" })}
      maxMonth={today().slice(0, 7)}
      net={{ text: rupees(Math.abs(now.net)), loss: now.net < 0 }}
      received={rupees(now.received)}
      salaries={rupees(now.salaries)}
      other={rupees(now.other)}
      chart={[...flow].reverse().map((m) => ({
        label: name(m.month, { month: "short" }),
        title: name(m.month, { month: "long", year: "numeric" }),
        values: [m.received, m.salaries + m.other],
      }))}
      spending={now.byCategory.map((x) => ({ name: x.category, text: rupees(x.n), share: spent ? x.n / spent : 0 }))}
      courses={[...courses]
        .sort((x, y) => received(y.id) - received(x.id))
        .map((x) => ({
          name: x.name,
          active: Number(x.active),
          admitted: Number(x.admitted),
          received: rupees(received(x.id)),
          share: received(x.id) / best,
          owed: rupees(owed(x.name)),
        }))}
      inquiries={{ all: inquiries.all, admitted: Number(inquiries.admitted) }}
      students={{ active: status("active"), completed: status("completed"), frozen: status("frozen"), dropped: status("dropped") }}
    />
  );
}
