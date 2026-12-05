import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageHead, pill } from "@/components/admin/kit";
import { Card, Input } from "@/components/admin/ui";
import { assignmentsOf, workState } from "@/lib/admin/portal";
import { requireStudent } from "@/lib/admin/student-auth";
import { today } from "@/lib/admin/util";
import { submitWork } from "./actions";

export default async function MyAssignment({ params }: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const [row] = await assignmentsOf(student.id, id);
  if (!row) notFound();
  const { a, s } = row;

  return (
    <>
      <PageHead title={a.title} sub={`${row.course} · due ${a.dueOn} · ${a.totalMarks} marks`}>
        <Link href="/student/assignments" className={pill}>← All assignments</Link>
      </PageHead>
      {(a.instructions || a.link) && (
        <Card title="What to do">
          {a.instructions && <p className="whitespace-pre-line text-[15px]">{a.instructions}</p>}
          {a.link && <p className="mt-3"><a href={a.link} target="_blank" rel="noreferrer" className={pill}>Open the task file ↗</a></p>}
        </Card>
      )}
      <Card title={workState(s, a.dueOn, a.totalMarks, today())}>
        {s?.feedback && <p className="mb-3 whitespace-pre-line rounded-lg border-l-4 border-olive bg-paper px-3 py-2 text-[15px]"><b>Teacher says:</b> {s.feedback}</p>}
        {s?.link && (
          <p className="mb-3 text-[15px]">
            <a href={s.link} target="_blank" rel="noreferrer" className={pill}>What you sent ↗</a>
            {s.late && <span className="ml-2 text-brand-red">sent late</span>}
          </p>
        )}
        {s?.status !== "checked" && (
          <ActionForm action={submitWork} submit={s?.link ? "Send again" : "Submit"} className="grid gap-3">
            <input type="hidden" name="assignmentId" value={a.id} />
            <Input label="Link to your work (Google Drive, GitHub, YouTube…)" name="link" type="url" required defaultValue={s?.link ?? ""} />
            <Input label="Note for the teacher" name="note" defaultValue={s?.note ?? ""} />
            <p className="text-[13px] text-muted">For Google Drive, set sharing to “Anyone with the link” so the teacher can open it.</p>
          </ActionForm>
        )}
      </Card>
    </>
  );
}
