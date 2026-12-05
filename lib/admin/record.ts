// One enrolment's full record: marks, attendance, fee, certificate and internship.
import { and, asc, desc, eq, gte, isNotNull, or } from "drizzle-orm";
import { accountOf } from "./accounts";
import { db, schema } from "./db";
import { summariesFor } from "./register";
import { eligibility, result, type Work } from "./results";
import { today } from "./util";

/** Callers must already have checked that this enrolment belongs to the signed-in person's reach. */
export async function recordOf(enrollmentId: number) {
  const { enrollments: e, students: s, courses: c, institutes: i, assignments: a, submissions: w, certificates: k, internships: n, internshipNotes: nn } = schema;
  const [row] = await db()
    .select({ e, student: s, course: c, institute: i })
    .from(e)
    .innerJoin(s, eq(s.id, e.studentId))
    .innerJoin(c, eq(c.id, e.courseId))
    .innerJoin(i, eq(i.id, e.instituteId))
    .where(eq(e.id, enrollmentId));
  if (!row) return null;

  // Assignments of the current batch since admission, plus anything this student already has work on.
  const inBatch = row.e.batchId ? and(eq(a.batchId, row.e.batchId), gte(a.dueOn, row.e.admittedOn)) : undefined;
  const [rows, account, presence, certificates, [internship]] = await Promise.all([
    db()
      .select({ a, w })
      .from(a)
      .leftJoin(w, and(eq(w.assignmentId, a.id), eq(w.enrollmentId, enrollmentId)))
      .where(inBatch ? or(inBatch, isNotNull(w.id)) : isNotNull(w.id))
      .orderBy(asc(a.dueOn), asc(a.id)),
    accountOf(db(), enrollmentId),
    summariesFor([enrollmentId]),
    db().select().from(k).where(eq(k.enrollmentId, enrollmentId)).orderBy(desc(k.id)),
    db().select().from(n).where(eq(n.enrollmentId, enrollmentId)),
  ]);
  const notes = internship ? await db().select().from(nn).where(eq(nn.internshipId, internship.id)).orderBy(desc(nn.id)) : [];
  const work: Work[] = rows.map((r) => ({
    title: r.a.title,
    dueOn: r.a.dueOn,
    totalMarks: r.a.totalMarks,
    isFinal: r.a.isFinal,
    status: r.w?.status ?? null,
    marks: r.w?.marks ?? null,
  }));
  const marks = result(work, row.institute.passingMarks, today());
  const attendance = presence.get(enrollmentId)!;
  const rules = eligibility({
    result: marks,
    attendance: attendance.percent,
    feeBalance: account.balance,
    dropped: row.student.status === "dropped",
    minAttendance: row.institute.minAttendance,
    passing: row.institute.passingMarks,
  });
  return {
    ...row,
    work,
    marks,
    attendance,
    account,
    ...rules,
    certificate: certificates.find((x) => !x.revoked) ?? null,
    revoked: certificates.filter((x) => x.revoked),
    internship: internship ?? null,
    notes,
  };
}
