import Link from "next/link";
import { requireUser } from "@/lib/admin/auth";
import { inWords, receiptNo } from "@/lib/admin/fees";
import { receiptById } from "@/lib/admin/receipt";
import { rupees } from "@/lib/admin/util";
import { site, whatsappDisplay } from "@/lib/config";
import { PrintButton } from "./PrintButton";
import "./receipt.css";

export default async function PrintReceipt({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { r, student, course, batch, batchTime, receivedBy } = await receiptById(user.instituteId, (await params).id);

  const info: [string, string][] = [
    ["Student", student.name],
    ["Father's name", student.fatherName],
    ["Roll no.", student.rollNo],
    ["Mobile", student.phone],
    ["Course", course],
    ["Batch / time", batch ? `${batch} · ${batchTime}` : "—"],
    ["Date", r.paidOn],
    ["Paid by", r.txnRef ? `${r.method} · ${r.txnRef}` : r.method],
  ];

  const slip = (copy: "Student copy" | "Office record") => (
    <section className="slip">
      {r.cancelledAt && <div className="slip-void">CANCELLED</div>}
      <div className="slip-head">
        {/* eslint-disable-next-line @next/next/no-img-element -- a plain image prints reliably */}
        <img src="/logo/alkausar.png" alt="" />
        <div>
          <p className="slip-name">Al-Kausar</p>
          <span className="slip-pill">Computer Institute</span>
          <p>WhatsApp {whatsappDisplay} · {site.email}</p>
        </div>
        <div className="slip-tag">
          <span>{copy}</span>
          <p>Fee receipt</p>
          <b>{receiptNo(r.number)}</b>
        </div>
      </div>
      <dl className="slip-info">
        {info.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <table className="slip-money">
        <tbody>
          <tr className="paid"><td>Amount received</td><td>{rupees(r.amount)}</td></tr>
          <tr><td colSpan={2} style={{ textAlign: "left", width: "auto", fontWeight: 400 }}>{inWords(r.amount)}</td></tr>
          <tr><td>Balance after this payment</td><td>{rupees(r.balanceAfter)}</td></tr>
          <tr><td>{r.nextDueOn && r.nextDueOn < r.paidOn ? "Overdue since" : "Next due date"}</td><td>{r.nextDueOn ?? "—"}</td></tr>
          {r.remarks && <tr><td colSpan={2} style={{ textAlign: "left", fontWeight: 400 }}>Remarks: {r.remarks}</td></tr>}
        </tbody>
      </table>
      <div className="slip-sign">
        <p>Paid by (student / guardian)</p>
        <div className="slip-stamp">Institute stamp</div>
        <p>Received by: {receivedBy}</p>
      </div>
      <div className="slip-note">
        {copy === "Student copy" ? "Keep this receipt safe. Valid only with the institute's stamp and signature." : "Office record: file in receipt number order."}
      </div>
    </section>
  );

  return (
    <>
      <div className="no-print flex justify-center gap-4 py-3">
        <PrintButton />
        <Link href={`/admin/receipts/${r.id}`} className="link-quiet self-center">Back</Link>
      </div>
      <main className="slip-page">
        {slip("Student copy")}
        {slip("Office record")}
      </main>
    </>
  );
}
