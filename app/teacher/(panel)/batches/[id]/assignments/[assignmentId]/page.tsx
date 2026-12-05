import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { AssignmentFields } from "@/components/admin/AssignmentFields";
import { Avatar, Chip, Disclosure, Empty, PageHead, Stat, card, pill, type Tone } from "@/components/admin/kit";
import { Card, Input, Select } from "@/components/admin/ui";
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
      <PageHead title={assignment.title} sub={`Due ${assignment.dueOn} · ${assignment.totalMarks} marks`}>
        <Link href={`/teacher/batches/${batch.id}`} className={pill}>← {batch.name}</Link>
      </PageHead>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Students" value={list.length} tone="grey" />
        <Stat label="Sent" value={work.filter((w) => w.submittedAt).length} />
        <Stat label="Waiting for marks" value={waiting} tone={waiting ? "amber" : "grey"} />
      </div>

      {!list.length && <Empty>No students in this batch.</Empty>}
      <ul className="mb-4 space-y-3">
        {list.map((x) => {
          const w = byEnrolment.get(x.enrollmentId);
          const tone: Tone = w?.status === "checked" ? "green" : w?.status === "submitted" ? "amber" : w ? "red" : "grey";
          return (
            <li key={x.enrollmentId} className={`${card} p-4`}>
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={x.name} tone={tone} />
                <p className="min-w-[140px] flex-1">
                  <b className="block">{x.name}</b>
                  <span className="text-[12.5px] text-muted">{x.rollNo}</span>
                </p>
                {w?.late && <Chip tone="red">sent late</Chip>}
                <Chip tone={tone}>{workState(w ?? null, assignment.dueOn, assignment.totalMarks, today())}</Chip>
              </div>
              {w?.note && <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-[13.5px] italic">“{w.note}”</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {w?.link && <a href={w.link} target="_blank" rel="noreferrer" className={pill}>Open work ↗</a>}
                <Disclosure title="Give marks or feedback">
                  <ActionForm action={checkWork} submit="Save" className="grid gap-2">
                    {ids}
                    <input type="hidden" name="enrollmentId" value={x.enrollmentId} />
                    <Select label="Result" name="status" defaultValue={w?.status === "resubmit" ? "resubmit" : "checked"} options={[["checked", "Checked"], ["resubmit", "Do it again"]]} />
                    <Input label={`Marks out of ${assignment.totalMarks}`} name="marks" type="number" min={0} max={assignment.totalMarks} defaultValue={w?.marks ?? ""} />
                    <Input label="Feedback" name="feedback" defaultValue={w?.feedback ?? ""} />
                  </ActionForm>
                </Disclosure>
              </div>
            </li>
          );
        })}
      </ul>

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
