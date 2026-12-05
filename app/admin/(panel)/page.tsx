import { and, asc, between, count, desc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { DashboardView } from "@/components/admin/DashboardView";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { cashflow } from "@/lib/admin/money";
import { lastMonths } from "@/lib/admin/report";
import { rupees, today } from "@/lib/admin/util";

const date = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const daysBefore = (iso: string, n: number) => new Date(Date.parse(iso) - n * 86_400_000).toISOString().slice(0, 10);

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
  const balanceTotal = accounts.reduce((n, x) => n + x.account.balance, 0);
  const on = (day: string) => Number(daily.find((d) => d.day === day)?.n ?? 0);
  const fortnight = Array.from({ length: 14 }, (_, i) => daysBefore(now, 13 - i)).map((day) => ({
    day,
    title: date(day, { day: "numeric", month: "long" }),
    amount: on(day),
    text: rupees(on(day)),
  }));

  return (
    <DashboardView
      name={user.name.split(" ")[0]}
      date={{ weekday: date(now, { weekday: "long" }), day: date(now, { day: "numeric" }), month: date(now, { month: "short" }) }}
      today={rupees(on(now))}
      yesterday={rupees(on(daysBefore(now, 1)))}
      fortnight={fortnight}
      overdue={{
        total: rupees(overdueTotal),
        accounts: overdue.length,
        share: balanceTotal ? overdueTotal / balanceTotal : 0,
        items: overdue.slice(0, 5).map((x) => ({ key: x.id, href: `/admin/students/${x.studentId}`, main: x.name, sub: `${x.rollNo} · ${x.course}`, side: rupees(x.account.overdue), alert: true })),
      }}
      students={{ active: active.n, taken: batches.reduce((n, x) => n + Number(x.taken), 0), seats: batches.reduce((n, x) => n + x.seats, 0) }}
      inquiries={{
        fresh: fresh.n,
        due: due.n,
        items: followUps.map((x) => ({ key: x.id, href: "/admin/inquiries?status=due", main: x.name, sub: `${x.course} · ${x.phone}`, side: date(x.followUpOn!, { day: "numeric", month: "short" }) })),
      }}
      receipts={recent.map((x) => ({ key: x.id, href: `/admin/receipts/${x.id}`, main: x.name, sub: `${receiptNo(x.number)} · ${x.method} · ${date(x.paidOn, { day: "numeric", month: "short" })}`, side: rupees(x.amount) }))}
      batches={batches.slice(0, 6).map((x) => ({ id: x.id, name: x.name, sub: `${x.course} · ${x.time}`, taken: Number(x.taken), seats: x.seats }))}
      chart={
        admin
          ? {
              title: "Money in and out",
              href: "/admin/reports",
              link: "Reports",
              series: [{ name: "Fees received", color: "#15803d" }, { name: "Spent", color: "#d97706" }],
              groups: [...flow].reverse().map((m) => ({
                label: date(`${m.month}-01`, { month: "short" }),
                title: date(`${m.month}-01`, { month: "long", year: "numeric" }),
                values: [m.received, m.salaries + m.other],
              })),
            }
          : {
              title: "Fees collected, 14 days",
              href: "/admin/receipts",
              link: "Receipts",
              series: [{ name: "Collected", color: "#15803d" }],
              groups: fortnight.map((x) => ({ label: date(x.day, { day: "numeric" }), title: x.title, values: [x.amount] })),
            }
      }
    />
  );
}
