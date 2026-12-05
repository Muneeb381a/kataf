import { ActionForm } from "@/components/admin/ActionForm";
import { ExpensesView } from "@/components/admin/ExpensesView";
import { Input, Select, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { methods } from "@/lib/admin/fees";
import { expensesBetween } from "@/lib/admin/money";
import { SALARY, categories, monthOr, monthRange } from "@/lib/admin/report";
import { rupees, today } from "@/lib/admin/util";
import { addExpense, cancelExpense } from "./actions";

export default async function Expenses({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser();
  const admin = user.role === "admin";
  const month = monthOr((await searchParams).month, today().slice(0, 7));
  const { from, to } = monthRange(month);
  // Salaries are private to the admin.
  const rows = (await expensesBetween(user.instituteId, from, to)).filter((r) => admin || r.x.category !== SALARY).reverse();
  const live = rows.filter((r) => !r.x.cancelledAt);
  const total = live.reduce((n, r) => n + r.x.amount, 0);
  const byCategory = [...new Set(live.map((r) => r.x.category))]
    .map((name) => ({ name, n: live.filter((r) => r.x.category === name).reduce((n, r) => n + r.x.amount, 0) }))
    .sort((a, b) => b.n - a.n);

  return (
    <ExpensesView
      month={month}
      maxMonth={today().slice(0, 7)}
      total={rupees(total)}
      categories={byCategory.map((c) => ({ name: c.name, text: rupees(c.n), share: total ? c.n / total : 0 }))}
      add={
        <ActionForm action={addExpense} submit="Save expense" resetOnOk className={grid}>
          <Select label="Category" name="category" options={categories.map((c) => [c, c])} />
          <Input label="Paid to" name="payee" required />
          <Input label="Amount (Rs.)" name="amount" type="number" min={1} required />
          <Select label="Paid by" name="method" options={methods.map((m) => [m, m])} />
          {admin && <Input label="Date" name="spentOn" type="date" max={today()} defaultValue={today()} />}
          <Input label="Note" name="note" />
        </ActionForm>
      }
      rows={rows.map(({ x, by }) => ({
        id: x.id,
        date: x.spentOn,
        day: String(Number(x.spentOn.slice(8))),
        month: new Date(`${x.spentOn}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
        category: x.salaryMonth ? `${x.category} ${x.salaryMonth}` : x.category,
        payee: x.payee,
        note: x.note,
        method: x.method,
        by,
        amount: rupees(x.amount),
        cancelled: x.cancelledAt ? (x.cancelReason ?? "") : null,
        cancel:
          admin && !x.cancelledAt ? (
            <ActionForm action={cancelExpense} submit="Cancel entry" className="grid gap-2">
              <input type="hidden" name="id" value={x.id} />
              <Input label="Reason" name="reason" required />
            </ActionForm>
          ) : undefined,
      }))}
    />
  );
}
