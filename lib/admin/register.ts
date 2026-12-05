import { and, asc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { syllabus } from "@/scripts/syllabus-data.mjs";
import { summarise, type Mark } from "./attendance";
import { db, schema } from "./db";

type Member = { id: number; instituteId: number; role: string };

/** A batch the user may work on: office staff any batch, a teacher only their own. */
export async function batchFor(user: Member, rawId: string | number) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const { batches: b, courses: c } = schema;
  const [row] = await db()
    .select({ batch: b, course: c.name, slug: c.slug })
    .from(b)
    .innerJoin(c, eq(c.id, b.courseId))
    .where(and(eq(b.id, id), eq(b.instituteId, user.instituteId), user.role === "teacher" ? eq(b.teacherId, user.id) : undefined));
  if (!row) notFound();
  return row;
}

/** The module names of a course, from the same syllabus that is printed for students. */
export const modulesOf = (slug: string): string[] =>
  syllabus.find((s: { slug: string }) => s.slug === slug)?.modules.map((m: { name: string }) => m.name) ?? [];

export async function rosterOf(batchId: number) {
  const { enrollments: e, students: s } = schema;
  return db()
    .select({ enrollmentId: e.id, name: s.name, rollNo: s.rollNo, status: s.status, admittedOn: e.admittedOn })
    .from(e)
    .innerJoin(s, eq(s.id, e.studentId))
    .where(eq(e.batchId, batchId))
    .orderBy(asc(s.name));
}

/** Attendance summary per enrolment, counting classes of whatever batch the student attended. */
export async function summariesFor(enrollmentIds: number[]) {
  const { attendance: a, classSessions: c } = schema;
  const rows = enrollmentIds.length
    ? await db()
        .select({ id: a.enrollmentId, status: a.status })
        .from(a)
        .innerJoin(c, eq(c.id, a.sessionId))
        .where(inArray(a.enrollmentId, enrollmentIds))
        .orderBy(asc(c.heldOn))
    : [];
  const byId = new Map<number, Mark[]>();
  for (const r of rows) byId.set(r.id, [...(byId.get(r.id) ?? []), r.status]);
  return new Map(enrollmentIds.map((id) => [id, summarise(byId.get(id) ?? [])]));
}
