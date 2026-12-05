import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { Card, Table, Title } from "@/components/admin/ui";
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
    <>
      <Title>Certificates</Title>
      <Card title={`Ready to issue (${ready.length})`}>
        <Table
          empty="Nobody meets every rule yet. A student's own list is under Students → Results and certificate."
          head={["Student", "Course", "Batch", "Marks", "Attendance"]}
          rows={ready.map(({ r, batch }) => [
            <Link key="l" href={`/admin/results/${r.e.id}`} className="link-quiet font-medium">{r.student.name}<small className="block text-muted">{r.student.rollNo}</small></Link>,
            r.course.name,
            batch,
            `${r.marks.percent}%`,
            `${r.attendance.percent}%`,
          ])}
        />
      </Card>
      <Card title="Issued">
        <Table
          empty="No certificates yet."
          head={["Code", "Name", "Course", "Date", "Status"]}
          rows={issued.map((x) => [
            x.enrollmentId ? <Link key="l" href={`/admin/results/${x.enrollmentId}`} className="link-quiet font-medium">{x.code}</Link> : x.code,
            x.studentName,
            x.course,
            x.issuedOn,
            x.revoked ? <span key="s" className="text-brand-red">Revoked</span> : "Valid",
          ])}
        />
      </Card>
    </>
  );
}
