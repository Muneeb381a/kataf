import Link from "next/link";
import { Card, Title } from "@/components/admin/ui";
import { assignmentsOf, workState } from "@/lib/admin/portal";
import { requireStudent } from "@/lib/admin/student-auth";
import { today } from "@/lib/admin/util";

export default async function MyAssignments() {
  const student = await requireStudent();
  const rows = await assignmentsOf(student.id);
  const now = today();
  const checked = rows.filter((r) => r.s?.status === "checked");
  const got = checked.reduce((n, r) => n + (r.s!.marks ?? 0), 0);
  const of = checked.reduce((n, r) => n + r.a.totalMarks, 0);

  return (
    <>
      <Title>Assignments</Title>
      {of > 0 && <p className="mb-3 text-[15px]">Marks on checked work: <b>{got} of {of} ({Math.floor((got * 100) / of)}%)</b></p>}
      {!rows.length && <p className="text-muted">No assignments yet.</p>}
      {rows.map((r) => (
        <Link key={`${r.a.id}-${r.enrollmentId}`} href={`/student/assignments/${r.a.id}`} className="block">
          <Card title={r.a.title}>
            <p className="text-[15px]">{r.course} · due {r.a.dueOn} · {r.a.totalMarks} marks{r.a.isFinal ? " · final project" : ""}</p>
            <p className="text-[15px] font-medium text-olive">{workState(r.s, r.a.dueOn, r.a.totalMarks, now)}</p>
          </Card>
        </Link>
      ))}
    </>
  );
}
