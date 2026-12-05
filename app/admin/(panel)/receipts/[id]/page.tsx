import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Title, grid, primaryLink } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { inWords, receiptNo } from "@/lib/admin/fees";
import { receiptById } from "@/lib/admin/receipt";
import { rupees } from "@/lib/admin/util";
import { cancelReceipt } from "../../fees/actions";

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { r, student, course, receivedBy, cancelledBy } = await receiptById(user.instituteId, (await params).id);
  const admin = user.role === "admin";
  const requested = !r.cancelledAt && r.cancelRequestedBy;

  const step = (value: string, submit: string, askReason: boolean) => (
    <ActionForm action={cancelReceipt} submit={submit} className={grid}>
      <input type="hidden" name="id" value={r.id} />
      <input type="hidden" name="step" value={value} />
      {askReason && <Input label="Reason" name="reason" required wide />}
    </ActionForm>
  );

  return (
    <>
      <Title action={<Link href={`/admin/receipts/${r.id}/print`} className={primaryLink}>Print receipt</Link>}>Receipt {receiptNo(r.number)}</Title>
      <Card>
        <p className="text-[24px] font-semibold">{rupees(r.amount)}</p>
        <p className="text-[14px] text-muted">{inWords(r.amount)}</p>
        <p className="mt-2">
          <Link href={`/admin/students/${student.id}`} className="link-quiet font-medium">{student.name} ({student.rollNo})</Link> · {course}
        </p>
        <p className="text-[15px]">{[r.paidOn, r.method, r.txnRef, `received by ${receivedBy}`, r.remarks].filter(Boolean).join(" · ")}</p>
        <p className="text-[15px]">Balance after: {rupees(r.balanceAfter)}</p>
        {r.cancelledAt && (
          <p className="mt-3 font-medium text-brand-red">
            Cancelled by {cancelledBy} on {r.cancelledAt.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}: {r.cancelReason}
          </p>
        )}
      </Card>

      {!r.cancelledAt && (
        <Card title="Cancel this receipt">
          {requested && <p className="mb-3 text-[15px]">Cancellation requested: <b>{r.cancelReason}</b></p>}
          {admin ? (
            requested ? (
              <div className="flex flex-wrap gap-3">
                {step("approve", "Approve and cancel", false)}
                {step("reject", "Reject request", false)}
              </div>
            ) : (
              step("approve", "Cancel receipt", true)
            )
          ) : requested ? (
            <p className="text-muted">Waiting for the admin.</p>
          ) : (
            step("request", "Ask admin to cancel", true)
          )}
        </Card>
      )}
    </>
  );
}
