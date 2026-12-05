import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Table, grid } from "@/components/admin/ui";
import { changeFee, addCharge, receivePayment } from "@/app/admin/(panel)/fees/actions";
import { changeBatch } from "@/app/admin/(panel)/students/actions";
import type { summarise } from "@/lib/admin/attendance";
import type { schema } from "@/lib/db";
import { Bar, Disclosure, pill } from "./kit";
import { methods, receiptNo, type ledger } from "@/lib/admin/fees";
import { rupees } from "@/lib/admin/util";

type Props = {
  e: typeof schema.enrollments.$inferSelect;
  course: string;
  setBy: string | null;
  account: ReturnType<typeof ledger<typeof schema.charges.$inferSelect>>;
  receipts: (typeof schema.receipts.$inferSelect)[];
  attendance: ReturnType<typeof summarise>;
  batches: { id: number; label: string }[];
  batchName: string | null;
  isAdmin: boolean;
  today: string;
};

export function EnrolmentCard({ e, course, setBy, account, receipts, attendance, batches, batchName, isAdmin, today }: Props) {
  const hidden = <input type="hidden" name="enrollmentId" value={e.id} />;
  // Keep the current batch in the list even if it has since finished.
  const batchOptions: [string | number, string][] = [["", "Decide later"], ...batches.map((b): [number, string] => [b.id, b.label])];
  if (e.batchId && !batches.some((b) => b.id === e.batchId)) batchOptions.push([e.batchId, batchName ?? "Current batch"]);

  return (
    <Card title={course}>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ["Total fee", rupees(account.total), ""],
            ["Paid", rupees(account.paid), "text-olive"],
            ["Balance", rupees(account.balance), ""],
            ["Overdue", account.overdue ? rupees(account.overdue) : "Nothing", account.overdue ? "text-brand-red" : "text-muted"],
          ] as const
        ).map(([label, value, tone]) => (
          <p key={label} className="rounded-xl bg-paper px-3 py-2">
            <span className="block text-[12px] font-semibold text-muted">{label}</span>
            <span className={`font-serif text-[21px] ${tone}`}>{value}</span>
          </p>
        ))}
      </div>
      <Bar value={account.total ? account.paid / account.total : 0} />
      <p className="mb-3 mt-2 text-[13px] text-muted">
        {[`Admitted ${e.admittedOn}`, batchName ?? "no batch yet", e.discount ? `discount ${rupees(e.discount)} (${e.discountReason})` : null, setBy && `fee set by ${setBy}`].filter(Boolean).join(" · ")}
      </p>
      {attendance.percent !== null && (
        <p className="mb-3 text-[14px]">
          Attendance <b>{attendance.percent}%</b> · {attendance.present} present, {attendance.late} late, {attendance.absent} absent, {attendance.leave} leave
        </p>
      )}
      <p className="mb-3">
        <Link href={`/admin/results/${e.id}`} className={pill}>Results, certificate and internship →</Link>
      </p>
      <Table
        empty="Nothing to pay."
        head={["Charge", "Due on", "Amount", "Paid", "Left"]}
        rows={account.lines.map((l) => [
          l.label,
          <span key="d" className={l.due && l.dueOn < today ? "text-brand-red" : ""}>{l.dueOn}</span>,
          rupees(l.amount),
          rupees(l.paid),
          rupees(l.due),
        ])}
      />

      {receipts.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
          <span className="text-muted">Receipts:</span>
          {receipts.map((r) => (
            <Link key={r.id} href={`/admin/receipts/${r.id}`} className={`link-quiet ${r.cancelledAt ? "text-muted line-through" : ""}`}>
              {receiptNo(r.number)} · {rupees(r.amount)}
            </Link>
          ))}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-dashed border-line pt-3">
      {account.balance > 0 && (
        <Disclosure title="Receive payment">
          <ActionForm action={receivePayment} submit="Save and make receipt" className={grid}>
            {hidden}
            <Input label="Amount (Rs.)" name="amount" type="number" min={1} max={account.balance} required defaultValue={account.dueNow || account.next?.due} />
            <Select label="Paid by" name="method" options={methods.map((m) => [m, m])} />
            <Input label="Transaction ID (not for cash)" name="txnRef" />
            {isAdmin && <Input label="Payment date" name="paidOn" type="date" max={today} defaultValue={today} />}
            <Input label="Remarks" name="remarks" />
          </ActionForm>
        </Disclosure>
      )}

      <Disclosure title="Add certificate or other charge">
        <ActionForm action={addCharge} submit="Add charge" resetOnOk className={grid}>
          {hidden}
          <Select label="Type" name="kind" options={[["certificate", "Certificate fee"], ["other", "Other"]]} />
          <Input label="Description" name="label" required />
          <Input label="Amount (Rs.)" name="amount" type="number" min={1} required />
          <Input label="Due on" name="dueOn" type="date" required defaultValue={today} />
        </ActionForm>
      </Disclosure>

      <Disclosure title="Change batch">
        <ActionForm action={changeBatch} submit="Save batch" className={grid}>
          {hidden}
          <Select label="Batch" name="batchId" defaultValue={e.batchId ?? ""} options={batchOptions} />
        </ActionForm>
      </Disclosure>

      {isAdmin && (
        <Disclosure title="Change agreed fee">
          <ActionForm action={changeFee} submit="Update fee" className={grid}>
            {hidden}
            <Input label="Admission fee (Rs.)" name="admissionFee" type="number" min={0} defaultValue={e.admissionFee} />
            <Input label="Course fee (Rs.)" name="courseFee" type="number" min={0} required defaultValue={e.courseFee} />
            <Input label="Instalments" name="installments" type="number" min={1} max={36} required defaultValue={e.installments} />
            <Input label="Discount (Rs.)" name="discount" type="number" min={0} defaultValue={e.discount} />
            <Input label="Discount reason" name="discountReason" defaultValue={e.discountReason ?? ""} />
            <Input label="Why is the fee changing?" name="reason" required />
          </ActionForm>
        </Disclosure>
      )}
      </div>
    </Card>
  );
}
