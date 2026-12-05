import { eq } from "drizzle-orm";
import { Card, Table, Title } from "@/components/admin/ui";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { overviewOf } from "@/lib/admin/portal";
import { requireStudent } from "@/lib/admin/student-auth";
import { rupees } from "@/lib/admin/util";

export default async function StudentHome() {
  const student = await requireStudent();
  const [courses, [institute]] = await Promise.all([
    overviewOf(student.id),
    db().select().from(schema.institutes).where(eq(schema.institutes.id, student.instituteId)),
  ]);

  return (
    <>
      <Title>{student.name}</Title>
      {!courses.length && <p className="text-muted">You are not enrolled on a course yet.</p>}
      {courses.map((c) => (
        <Card key={c.id} title={c.course}>
          <p className="mb-3 text-[15px] text-muted">{c.batch ? `${c.batch.name} · ${c.batch.days} · ${c.batch.time}` : "Batch not decided yet"}</p>

          <p className="text-[15px]">
            Attendance: <b className={c.attendance.percent !== null && c.attendance.percent < institute.minAttendance ? "text-brand-red" : ""}>
              {c.attendance.percent === null ? "no classes yet" : `${c.attendance.percent}%`}
            </b>
            <span className="text-muted"> (certificate needs {institute.minAttendance}%)</span>
          </p>
          <p className="text-[15px]">
            Fee left: <b>{rupees(c.account.balance)}</b>
            {c.account.overdue > 0 && <b className="text-brand-red"> · {rupees(c.account.overdue)} overdue</b>}
            {c.account.next && <span className="text-muted"> · next due {c.account.next.dueOn}</span>}
          </p>

          {c.receipts.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer font-medium text-olive">My payments ({c.receipts.length})</summary>
              <Table empty="" head={["Receipt", "Date", "Method", "Amount"]} rows={c.receipts.map((r) => [receiptNo(r.number), r.paidOn, r.method, rupees(r.amount)])} />
            </details>
          )}

          <details className="mt-3">
            <summary className="cursor-pointer font-medium text-olive">
              Syllabus: {c.modules.filter((m) => m.progress?.doneOn).length} of {c.modules.length} modules done
            </summary>
            <ol className="mt-2">
              {c.modules.map((m, i) => (
                <li key={m.name} className="border-b border-line py-2 text-[15px]">
                  {i + 1}. {m.name}
                  <small className="ml-2 text-muted">{m.progress?.doneOn ? "done" : m.progress?.startedOn ? "in progress" : ""}</small>
                  {m.progress?.link && (
                    <a href={m.progress.link} target="_blank" rel="noreferrer" className="link-quiet ml-2 text-olive">Notes</a>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </Card>
      ))}
    </>
  );
}
