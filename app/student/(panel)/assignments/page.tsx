import { MyWorkView } from "@/components/admin/MyWorkView";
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
    <MyWorkView
      score={of > 0 ? { got, of } : null}
      rows={rows.map((r) => ({
        key: `${r.a.id}-${r.enrollmentId}`,
        id: r.a.id,
        title: r.a.title,
        course: r.course,
        due: r.a.dueOn,
        total: r.a.totalMarks,
        final: r.a.isFinal,
        state: workState(r.s, r.a.dueOn, r.a.totalMarks, now),
        tone: r.s?.status === "checked" ? "green" : r.s?.status === "submitted" ? "amber" : r.s || now > r.a.dueOn ? "red" : "grey",
      }))}
    />
  );
}
