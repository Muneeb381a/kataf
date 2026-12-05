import { and, desc, eq, ne } from "drizzle-orm";
import { CertificatesView } from "@/components/admin/CertificatesView";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { recordOf } from "@/lib/admin/record";

export default async function Certificates() {
  const user = await requireUser();
  const { certificates: k, enrollments: e, students: s, batches: b } = schema;
  const [issued, open] = await Promise.all([
    db().select().from(k).where(eq(k.instituteId, user.instituteId)).orderBy(desc(k.id)).limit(100),
    // Candidates: students in a batch who have not dropped.
    db()
      .select({ id: e.id, batch: b.name })
      .from(e)
      .innerJoin(s, eq(s.id, e.studentId))
      .innerJoin(b, eq(b.id, e.batchId))
      .where(and(eq(e.instituteId, user.instituteId), ne(s.status, "dropped"))),
  ]);
  const has = new Set(issued.filter((x) => !x.revoked).map((x) => x.enrollmentId));
  // One record at a time: the database connection pool is small.
  const ready = [];
  for (const o of open.filter((x) => !has.has(x.id))) {
    const r = await recordOf(o.id);
    if (r?.eligible) ready.push({ r, batch: o.batch });
  }

  return (
    <CertificatesView
      ready={ready.map(({ r, batch }) => ({
        id: r.e.id,
        name: r.student.name,
        rollNo: r.student.rollNo,
        course: r.course.name,
        batch,
        marks: r.marks.percent ?? 0,
        attendance: r.attendance.percent ?? 0,
      }))}
      issued={issued.map((x) => ({ id: x.id, enrollmentId: x.enrollmentId, code: x.code, name: x.studentName, course: x.course, date: x.issuedOn, revoked: x.revoked }))}
    />
  );
}
