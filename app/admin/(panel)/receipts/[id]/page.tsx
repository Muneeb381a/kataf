import { ActionForm } from "@/components/admin/ActionForm";
import { Disclosure } from "@/components/admin/kit";
import { ReceiptSlip } from "@/components/admin/ReceiptSlip";
import { Input, grid } from "@/components/admin/ui";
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
    <ReceiptSlip
      id={r.id}
      no={receiptNo(r.number)}
      amount={rupees(r.amount)}
      words={inWords(r.amount)}
      student={student}
      course={course}
      lines={[
        ["Date", r.paidOn],
        ["Paid by", r.method],
        ...(r.txnRef ? ([["Transaction ID", r.txnRef]] as [string, string][]) : []),
        ["Received by", receivedBy],
        ...(r.remarks ? ([["Remarks", r.remarks]] as [string, string][]) : []),
        ["Balance after", rupees(r.balanceAfter)],
      ]}
      cancelled={r.cancelledAt ? `By ${cancelledBy} on ${r.cancelledAt.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })}: ${r.cancelReason}` : null}
      cancel={
        r.cancelledAt ? null : (
          <>
            {requested && <p className="mb-3 text-[15px]">Cancellation requested: <b>{r.cancelReason}</b></p>}
            {admin ? (
              requested ? (
                <div className="flex flex-wrap gap-3">
                  {step("approve", "Approve and cancel", false)}
                  {step("reject", "Reject request", false)}
                </div>
              ) : (
                <Disclosure title="Cancel this receipt" danger>{step("approve", "Cancel receipt", true)}</Disclosure>
              )
            ) : requested ? (
              <p className="text-muted">Waiting for the admin.</p>
            ) : (
              <Disclosure title="Cancel this receipt" danger>{step("request", "Ask admin to cancel", true)}</Disclosure>
            )}
          </>
        )
      }
    />
  );
}
