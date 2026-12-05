import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { AssignmentFields } from "@/components/admin/AssignmentFields";
import { Card, Input, Select, Title } from "@/components/admin/ui";
import { requireMember } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { workState } from "@/lib/admin/portal";
import { batchFor, rosterOf } from "@/lib/admin/register";
import { today } from "@/lib/admin/util";
import { checkWork, deleteAssignment, updateAssignment } from "../actions";

export default async function CheckAssignment({ params }: { params: Promise<{ id: string; assignmentId: string }> }) {
  const user = await requireMember();
  const p = await params;
  const { batch } = await batchFor(user, p.id);
  const assignmentId = Number(p.assignmentId);
  if (!Number.isInteger(assignmentId) || assignmentId < 1 || assignmentId > 2_147_483_647) notFound();
  const { assignments: a, submissions: s } = schema;
  const [assignment] = await db().select().from(a).where(and(eq(a.id, assignmentId), eq(a.batchId, batch.id)));
  if (!assignment) notFound();
  const [work, roster] = await Promise.all([db().select().from(s).where(eq(s.assignmentId, assignmentId)), rosterOf(batch.id)]);
  const byEnrolment = new Map(work.map((w) => [w.enrollmentId, w]));
  const list = roster.filter((x) => x.status === "active" || byEnrolment.has(x.enrollmentId));
  const waiting = work.filter((w) => w.status === "submitted").length;
  const ids = (
    <>
      <input type="hidden" name="batchId" value={batch.id} />
      <input type="hidden" name="assignmentId" value={assignment.id} />
    </>
  );

  return (
    <>
      <Title action={<Link href={`/teacher/batches/${batch.id}`} className="link-quiet text-olive">Back to {batch.name}</Link>}>{assignment.title}</Title>
      <p className="-mt-3 mb-4 text-[15px] text-muted">
        Due {assignment.dueOn} · {assignment.totalMarks} marks · {work.filter((w) => w.submittedAt).length} of {list.length} sent · {waiting} waiting for marks
      </p>

      {!list.length && <p className="text-muted">No students in this batch.</p>}
      {list.map((x) => {
        const w = byEnrolment.get(x.enrollmentId);
        return (
          <Card key={x.enrollmentId}>
            <p className="text-[15px]"><b>{x.name}</b> <span className="text-muted">{x.rollNo}</span></p>
            <p className="text-[14px]">
              {workState(w ?? null, assignment.dueOn, assignment.totalMarks, today())}
              {w?.late && <span className="text-brand-red"> · sent late</span>}
              {w?.link && <> · <a href={w.link} target="_blank" rel="noreferrer" className="link-quiet font-medium text-olive">Open work</a></>}
            </p>
            {w?.note && <p className="text-[14px] text-muted">“{w.note}”</p>}
            <details className="mt-2">
              <summary className="cursor-pointer text-[14px] text-olive">Give marks or feedback</summary>
              <ActionForm action={checkWork} submit="Save" className="mt-2 grid gap-2">
                {ids}
                <input type="hidden" name="enrollmentId" value={x.enrollmentId} />
                <Select label="Result" name="status" defaultValue={w?.status === "resubmit" ? "resubmit" : "checked"} options={[["checked", "Checked"], ["resubmit", "Do it again"]]} />
                <Input label={`Marks out of ${assignment.totalMarks}`} name="marks" type="number" min={0} max={assignment.totalMarks} defaultValue={w?.marks ?? ""} />
                <Input label="Feedback" name="feedback" defaultValue={w?.feedback ?? ""} />
              </ActionForm>
            </details>
          </Card>
        );
      })}

      <Card>
        <details>
          <summary className="cursor-pointer font-medium text-olive">Edit or delete this assignment</summary>
          <ActionForm action={updateAssignment} submit="Save changes" className="mt-3 grid gap-3">
            {ids}
            <AssignmentFields v={assignment} />
          </ActionForm>
          {!work.length && (
            <ActionForm action={deleteAssignment} submit="Delete assignment" className="mt-3">
              {ids}
            </ActionForm>
          )}
        </details>
      </Card>
    </>
  );
}
