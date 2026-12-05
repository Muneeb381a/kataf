import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Table, Title, grid, inputCls } from "@/components/admin/ui";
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
  const total = rows.filter((r) => !r.x.cancelledAt).reduce((n, r) => n + r.x.amount, 0);

  return (
    <>
      <Title>Expenses</Title>
      <Card title="Add an expense">
        <ActionForm action={addExpense} submit="Save expense" resetOnOk className={grid}>
          <Select label="Category" name="category" options={categories.map((c) => [c, c])} />
          <Input label="Paid to" name="payee" required />
          <Input label="Amount (Rs.)" name="amount" type="number" min={1} required />
          <Select label="Paid by" name="method" options={methods.map((m) => [m, m])} />
          {admin && <Input label="Date" name="spentOn" type="date" max={today()} defaultValue={today()} />}
          <Input label="Note" name="note" />
        </ActionForm>
      </Card>

      <form className="mb-4 flex max-w-[320px] gap-2">
        <input className={inputCls} type="month" name="month" defaultValue={month} max={today().slice(0, 7)} aria-label="Month" />
        <button className="rounded border border-olive px-4 text-olive">Show</button>
      </form>
      <Card title={`${month}: ${rupees(total)}`}>
        <Table
          empty="No expenses in this month."
          head={["Date", "Category", "Paid to", "Method", "Entered by", "Amount", ""]}
          rows={rows.map(({ x, by }) => [
            x.spentOn,
            x.salaryMonth ? `${x.category} (${x.salaryMonth})` : x.category,
            <span key="p">{x.payee}<small className="block text-muted">{x.note}</small></span>,
            x.method,
            by,
            x.cancelledAt ? <s key="a" className="text-muted">{rupees(x.amount)}</s> : rupees(x.amount),
            x.cancelledAt ? (
              <small key="c" className="text-muted">Cancelled: {x.cancelReason}</small>
            ) : admin ? (
              <details key="c">
                <summary className="cursor-pointer text-[14px] text-brand-red">Cancel</summary>
                <ActionForm action={cancelExpense} submit="Cancel entry" className="mt-2 grid gap-2">
                  <input type="hidden" name="id" value={x.id} />
                  <Input label="Reason" name="reason" required />
                </ActionForm>
              </details>
            ) : null,
          ])}
        />
      </Card>
    </>
  );
}
