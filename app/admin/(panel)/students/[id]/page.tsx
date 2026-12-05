import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { EnrolFields } from "@/components/admin/EnrolFields";
import { StudentFields } from "@/components/admin/StudentFields";
import { Card, Select, Table, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { enrolOptions } from "@/lib/admin/options";
import { rupees, today } from "@/lib/admin/util";
import { addEnrolment, updateStudent } from "../actions";

export default async function Student({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const studentId = Number((await params).id);
  if (!Number.isInteger(studentId) || studentId < 1 || studentId > 2_147_483_647) notFound();
  const { students: s, enrollments: e, courses: c, batches: b, users: u } = schema;
  const [student] = await db().select().from(s).where(and(eq(s.id, studentId), eq(s.instituteId, user.instituteId)));
  if (!student) notFound();
  const [taken, options] = await Promise.all([
    db()
      .select({ e, course: c.name, batch: b.name, by: u.name })
      .from(e)
      .innerJoin(c, eq(c.id, e.courseId))
      .leftJoin(b, eq(b.id, e.batchId))
      .leftJoin(u, eq(u.id, e.feeSetBy))
      .where(eq(e.studentId, studentId))
      .orderBy(asc(e.id)),
    enrolOptions(user.instituteId),
  ]);

  return (
    <>
      <Title>
        {student.name} <span className="text-[18px] text-muted">{student.rollNo}</span>
      </Title>

      <Card title="Courses and agreed fee">
        <Table
          empty="Not enrolled on any course."
          head={["Course", "Batch", "Admitted", "Admission", "Course fee", "Discount", "Payable", "Instalments", "Set by"]}
          rows={taken.map((t) => [
            t.course,
            t.batch ?? "—",
            t.e.admittedOn,
            rupees(t.e.admissionFee),
            rupees(t.e.courseFee),
            t.e.discount ? (
              <span key="d">
                {rupees(t.e.discount)}
                <small className="block text-muted">{t.e.discountReason}</small>
              </span>
            ) : "—",
            <b key="p">{rupees(t.e.admissionFee + t.e.courseFee - t.e.discount)}</b>,
            t.e.installments,
            t.by ?? "—",
          ])}
        />
        <details className="mt-4">
          <summary className="cursor-pointer font-medium text-olive">+ Add another course</summary>
          <ActionForm action={addEnrolment} submit="Add course" className={`mt-3 ${grid}`}>
            <input type="hidden" name="studentId" value={student.id} />
            <EnrolFields {...options} date={today()} />
          </ActionForm>
        </details>
      </Card>

      <Card title="Details">
        <ActionForm action={updateStudent} submit="Save changes" className={grid}>
          <input type="hidden" name="id" value={student.id} />
          <StudentFields v={student} />
          <Select label="Status" name="status" defaultValue={student.status} options={[["active", "Active"], ["frozen", "Frozen"], ["completed", "Completed"], ["dropped", "Dropped"]]} />
        </ActionForm>
      </Card>
    </>
  );
}
