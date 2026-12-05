import { and, asc, eq, isNull } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid, inputCls } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { methods } from "@/lib/admin/fees";
import { monthOr } from "@/lib/admin/report";
import { rupees, today } from "@/lib/admin/util";
import { addStaff, paySalary, updateStaff } from "../expenses/actions";

function StaffFields({ s }: { s?: typeof schema.staff.$inferSelect }) {
  return (
    <>
      <Input label="Name" name="name" required defaultValue={s?.name} />
      <Input label="Job" name="job" required defaultValue={s?.job} placeholder="e.g. Teacher" />
      <Input label="Phone" name="phone" defaultValue={s?.phone ?? ""} />
      <Input label="Monthly salary (Rs.)" name="monthlySalary" type="number" min={0} required defaultValue={s?.monthlySalary} />
    </>
  );
}

export default async function Salaries({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser("admin");
  const month = monthOr((await searchParams).month, today().slice(0, 7));
  const { staff: s, expenses: x } = schema;
  const [people, payments] = await Promise.all([
    db().select().from(s).where(eq(s.instituteId, user.instituteId)).orderBy(asc(s.name)),
    db().select().from(x).where(and(eq(x.instituteId, user.instituteId), eq(x.salaryMonth, month), isNull(x.cancelledAt))),
  ]);
  const paid = (staffId: number) => payments.filter((p) => p.staffId === staffId).reduce((n, p) => n + p.amount, 0);
  const left = people.filter((p) => p.active).reduce((n, p) => n + Math.max(p.monthlySalary - paid(p.id), 0), 0);

  return (
    <>
      <Title>Salaries</Title>
      <form className="mb-4 flex max-w-[320px] gap-2">
        <input className={inputCls} type="month" name="month" defaultValue={month} max={today().slice(0, 7)} aria-label="Month" />
        <button className="rounded border border-olive px-4 text-olive">Show</button>
      </form>
      <p className="mb-3 text-[15px]">
        Still to pay for {month}: <b>{rupees(left)}</b>. To correct a wrong payment, cancel it under Expenses.
      </p>

      {people.map((p) => {
        const got = paid(p.id);
        const due = Math.max(p.monthlySalary - got, 0);
        return (
          <Card key={p.id} title={`${p.name} · ${p.job}${p.active ? "" : " (left)"}`}>
            <p className="mb-3 text-[15px]">
              Salary {rupees(p.monthlySalary)} · paid for {month}: {rupees(got)} · <b className={due ? "text-brand-red" : "text-olive"}>{due ? `${rupees(due)} left` : "paid in full"}</b>
            </p>
            {due > 0 && (
              <ActionForm key={`${month}-${got}`} action={paySalary} submit="Record payment" className={grid}>
                <input type="hidden" name="staffId" value={p.id} />
                <input type="hidden" name="salaryMonth" value={month} />
                <Input label="Amount (Rs.)" name="amount" type="number" min={1} max={due} required defaultValue={due} />
                <Select label="Paid by" name="method" options={methods.map((m) => [m, m])} />
                <Input label="Note" name="note" />
              </ActionForm>
            )}
            <details className="mt-3">
              <summary className="cursor-pointer text-[14px] text-olive">Edit</summary>
              <ActionForm action={updateStaff} submit="Save" className={`mt-2 ${grid}`}>
                <input type="hidden" name="id" value={p.id} />
                <StaffFields s={p} />
                <Select label="Still working" name="active" defaultValue={p.active ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No"]]} />
              </ActionForm>
            </details>
          </Card>
        );
      })}

      <Card title="Add a staff member">
        <ActionForm action={addStaff} submit="Add" resetOnOk className={grid}>
          <StaffFields />
        </ActionForm>
      </Card>
    </>
  );
}
