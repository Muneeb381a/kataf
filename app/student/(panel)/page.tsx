import { eq } from "drizzle-orm";
import { StudentHomeView } from "@/components/admin/StudentHomeView";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { overviewOf } from "@/lib/admin/portal";
import { recordOf } from "@/lib/admin/record";
import { requireStudent } from "@/lib/admin/student-auth";
import { rupees, today } from "@/lib/admin/util";
import { kindOnDate, planText, type Group } from "@/lib/timetable";

export default async function StudentHome() {
  const student = await requireStudent();
  const [courses, [institute]] = await Promise.all([
    overviewOf(student.id),
    db().select().from(schema.institutes).where(eq(schema.institutes.id, student.instituteId)),
  ]);

  // `courses` holds only this student's enrolments, so their ids are safe to look up.
  const records: NonNullable<Awaited<ReturnType<typeof recordOf>>>[] = [];
  for (const c of courses) records.push((await recordOf(c.id))!);

  return (
    <StudentHomeView
      courses={courses.map((c, index) => {
        const r = records[index];
        return {
          id: c.id,
          course: c.course,
          batch: c.batch ? `${c.batch.name} · ${c.batch.time} · ${planText(c.track as Group)}${kindOnDate(c.track as Group, today()) ? ` · Today: ${kindOnDate(c.track as Group, today())}` : ""}` : "Batch not decided yet",
          attendance: c.attendance.percent,
          min: institute.minAttendance,
          fee: {
            left: rupees(c.account.balance),
            overdue: c.account.overdue > 0 ? rupees(c.account.overdue) : null,
            next: c.account.next?.dueOn ?? null,
            paid: c.account.total ? c.account.paid / c.account.total : 1,
          },
          payments: c.receipts.map((x) => ({ no: receiptNo(x.number), date: x.paidOn, method: x.method, amount: rupees(x.amount) })),
          certificate: r.certificate ? { code: r.certificate.code } : null,
          checks: r.checks,
          internship: r.internship ? `Internship: ${r.internship.role} with ${r.internship.mentor} (${r.internship.status})` : null,
          modules: c.modules.map((m) => ({
            name: m.name,
            state: m.progress?.doneOn ? "done" : m.progress?.startedOn ? "doing" : "todo",
            link: m.progress?.link ?? null,
          })),
        };
      })}
    />
  );
}
