import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Table, Title, grid, inputCls } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { methods, receiptNo } from "@/lib/admin/fees";
import { expensesBetween } from "@/lib/admin/money";
import { rupees, today } from "@/lib/admin/util";
import { closeDay } from "../actions";

export default async function Day({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const user = await requireUser();
  const asked = (await searchParams).day ?? "";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked)) && new Date(asked).toISOString().startsWith(asked) ? asked : today();
  const { receipts: r, enrollments: e, students: s, users: u, dayClosings: d } = schema;
  const [rows, closings, spent] = await Promise.all([
    db()
      .select({ r, name: s.name, by: u.name })
      .from(r)
      .innerJoin(e, eq(e.id, r.enrollmentId))
      .innerJoin(s, eq(s.id, e.studentId))
      .innerJoin(u, eq(u.id, r.receivedBy))
      .where(and(eq(r.instituteId, user.instituteId), eq(r.paidOn, day)))
      .orderBy(r.number),
    db()
      .select({ d, by: u.name })
      .from(d)
      .innerJoin(u, eq(u.id, d.closedBy))
      .where(and(eq(d.instituteId, user.instituteId), eq(d.day, day)))
      .orderBy(desc(d.id)),
    expensesBetween(user.instituteId, day, day),
  ]);

  const good = rows.filter((x) => !x.r.cancelledAt);
  const total = (list: typeof good) => list.reduce((n, x) => n + x.r.amount, 0);
  const cash = total(good.filter((x) => x.r.method === "Cash"));
  // Only the total is shown here, so salary details stay with the admin.
  const paidOut = spent.filter((s) => !s.x.cancelledAt && s.x.method === "Cash").reduce((n, s) => n + s.x.amount, 0);
  const expected = cash - paidOut;
  const collectors = [...new Set(good.map((x) => x.by))];
  const stale = closings[0] && closings[0].d.expectedCash !== expected;

  return (
    <>
      <Title>Day closing</Title>
      <form className="mb-4 flex max-w-[320px] gap-2">
        <input className={inputCls} type="date" name="day" defaultValue={day} max={today()} aria-label="Day" />
        <button className="rounded border border-olive px-4 text-olive">Show</button>
      </form>

      <Card title={`Collected on ${day}: ${rupees(total(good))}`}>
        <p className="text-[15px]">{methods.map((m) => `${m} ${rupees(total(good.filter((x) => x.r.method === m)))}`).join(" · ")}</p>
        {collectors.length > 0 && <p className="text-[15px] text-muted">{collectors.map((c) => `${c}: ${rupees(total(good.filter((x) => x.by === c)))}`).join(" · ")}</p>}
      </Card>

      <Card title="Cash count">
        {closings.map(({ d: c, by }) => (
          <p key={c.id} className="text-[15px]">
            Counted {rupees(c.countedCash)} against {rupees(c.expectedCash)} by {by}
            {c.countedCash !== c.expectedCash && <b className="text-brand-red"> (difference {rupees(c.countedCash - c.expectedCash)})</b>}
            {c.note && <span className="text-muted"> · {c.note}</span>}
          </p>
        ))}
        {stale && <p className="font-medium text-brand-red">Cash entries changed after closing: now {rupees(expected)}. Count again.</p>}
        <p className="my-2 text-[15px]">Cash received {rupees(cash)} − cash expenses {rupees(paidOut)} = system says cash should be <b>{rupees(expected)}</b>.
          {expected < 0 && " More was paid out than received today: count only today's cash and explain in the note."}</p>
        <ActionForm action={closeDay} submit="Close day" className={grid}>
          <input type="hidden" name="day" value={day} />
          <Input label="Cash counted (Rs.)" name="countedCash" type="number" min={0} required />
          <Input label="Note (needed if different)" name="note" />
        </ActionForm>
      </Card>

      <Card title="Receipts">
        <Table
          empty="No receipts on this day."
          head={["Receipt", "Student", "Method", "Received by", "Amount"]}
          rows={rows.map((x) => [
            <Link key="l" href={`/admin/receipts/${x.r.id}`} className="link-quiet">{receiptNo(x.r.number)}</Link>,
            x.name,
            x.r.method,
            x.by,
            x.r.cancelledAt ? <s key="a" className="text-muted">{rupees(x.r.amount)}</s> : rupees(x.r.amount),
          ])}
        />
      </Card>
    </>
  );
}
