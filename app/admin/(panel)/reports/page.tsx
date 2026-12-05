import { count, eq, sql } from "drizzle-orm";
import { Card, Table, Title, inputCls } from "@/components/admin/ui";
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
  const link = "link-quiet text-olive";

  return (
    <>
      <Title>Reports</Title>
      <form className="mb-4 flex max-w-[320px] gap-2">
        <input className={inputCls} type="month" name="month" defaultValue={month} max={today().slice(0, 7)} aria-label="Month" />
        <button className="rounded border border-olive px-4 text-olive">Show</button>
      </form>

      <Card title={`${month}: ${now.net < 0 ? "loss" : "left over"} ${rupees(Math.abs(now.net))}`}>
        <p className="text-[15px]">
          Fees received <b>{rupees(now.received)}</b> · Salaries <b>{rupees(now.salaries)}</b> · Other expenses <b>{rupees(now.other)}</b>
        </p>
        {now.byCategory.length > 0 && <p className="mt-1 text-[14px] text-muted">{now.byCategory.map((x) => `${x.category} ${rupees(x.n)}`).join(" · ")}</p>}
      </Card>

      <Card title="Last 6 months">
        <Table
          empty=""
          head={["Month", "Received", "Salaries", "Other expenses", "Left over"]}
          rows={flow.map((m) => [m.month, rupees(m.received), rupees(m.salaries), rupees(m.other), <b key="n" className={m.net < 0 ? "text-brand-red" : ""}>{rupees(m.net)}</b>])}
        />
      </Card>

      <Card title="By course">
        <Table
          empty="No admissions yet."
          head={["Course", "Active students", `Admitted in ${month}`, `Received in ${month}`, "Still to receive (all time)"]}
          rows={courses.map((x) => [x.name, x.active, x.admitted, rupees(Number(income.find((i) => i.id === x.id)?.n ?? 0)), rupees(owed(x.name))])}
        />
      </Card>

      <Card title="Inquiries and students">
        <p className="text-[15px]">
          Inquiries received in {month}: <b>{inquiries.all}</b> · admitted so far: <b>{Number(inquiries.admitted)}</b>
          {inquiries.all > 0 && ` (${Math.round((Number(inquiries.admitted) / inquiries.all) * 100)}%)`}
        </p>
        <p className="text-[15px]">
          Students today: {status("active")} active · {status("completed")} completed · {status("frozen")} frozen · {status("dropped")} dropped
        </p>
      </Card>

      <Card title="Download for Excel">
        <p className="flex flex-wrap gap-4 text-[15px]">
          {[["receipts", `Receipts ${month}`], ["expenses", `Expenses ${month}`], ["due", "Fee balances today"], ["students", "All students"]].map(([type, text]) => (
            <a key={type} href={`/admin/reports/export?type=${type}&month=${month}`} className={link}>{text}</a>
          ))}
        </p>
      </Card>
    </>
  );
}
