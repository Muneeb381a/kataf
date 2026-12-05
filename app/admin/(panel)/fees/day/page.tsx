import { and, desc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { DayView } from "@/components/admin/DayView";
import { Input } from "@/components/admin/ui";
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
    <DayView
      day={day}
      maxDay={today()}
      total={rupees(total(good))}
      methods={methods.map((m): [string, string] => [m, rupees(total(good.filter((x) => x.r.method === m)))])}
      collectors={collectors.map((c): [string, string] => [c, rupees(total(good.filter((x) => x.by === c)))])}
      cash={rupees(cash)}
      paidOut={rupees(paidOut)}
      expected={rupees(expected)}
      short={expected < 0}
      stale={Boolean(stale)}
      closings={closings.map(({ d: c, by }) => ({
        id: c.id,
        text: `Counted ${rupees(c.countedCash)} against ${rupees(c.expectedCash)} by ${by}`,
        difference: c.countedCash !== c.expectedCash ? rupees(c.countedCash - c.expectedCash) : null,
        note: c.note,
      }))}
      form={
        // key: another day must start with empty boxes
        <ActionForm key={day} action={closeDay} submit="Close day" className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="day" value={day} />
          <Input label="Cash counted (Rs.)" name="countedCash" type="number" min={0} required />
          <Input label="Note (needed if different)" name="note" />
        </ActionForm>
      }
      slips={rows.map((x) => ({
        id: x.r.id,
        no: receiptNo(x.r.number),
        name: x.name,
        method: x.r.method,
        by: x.by,
        amount: rupees(x.r.amount),
        cancelled: Boolean(x.r.cancelledAt),
      }))}
    />
  );
}
