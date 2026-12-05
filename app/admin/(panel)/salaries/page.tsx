import { and, asc, eq, isNull } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { SalariesView } from "@/components/admin/SalariesView";
import { Input, Select, grid } from "@/components/admin/ui";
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
  const active = people.filter((p) => p.active);
  const left = active.reduce((n, p) => n + Math.max(p.monthlySalary - paid(p.id), 0), 0);

  return (
    <SalariesView
      month={month}
      maxMonth={today().slice(0, 7)}
      payroll={rupees(active.reduce((n, p) => n + p.monthlySalary, 0))}
      paid={rupees(payments.reduce((n, p) => n + p.amount, 0))}
      left={rupees(left)}
      add={
        <ActionForm action={addStaff} submit="Add" resetOnOk className={grid}>
          <StaffFields />
        </ActionForm>
      }
      people={people.map((p) => {
        const got = paid(p.id);
        const due = Math.max(p.monthlySalary - got, 0);
        return {
          id: p.id,
          name: p.name,
          job: p.job,
          phone: p.phone,
          active: p.active,
          salary: rupees(p.monthlySalary),
          paid: rupees(got),
          left: due ? rupees(due) : null,
          share: p.monthlySalary ? got / p.monthlySalary : 1,
          pay:
            due > 0 ? (
              <ActionForm key={`${month}-${got}`} action={paySalary} submit="Record payment" className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="staffId" value={p.id} />
                <input type="hidden" name="salaryMonth" value={month} />
                <Input label="Amount (Rs.)" name="amount" type="number" min={1} max={due} required defaultValue={due} />
                <Select label="Paid by" name="method" options={methods.map((m) => [m, m])} />
                <Input label="Note" name="note" />
              </ActionForm>
            ) : undefined,
          edit: (
            <ActionForm action={updateStaff} submit="Save" className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={p.id} />
              <StaffFields s={p} />
              <Select label="Still working" name="active" defaultValue={p.active ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No"]]} />
            </ActionForm>
          ),
        };
      })}
    />
  );
}
