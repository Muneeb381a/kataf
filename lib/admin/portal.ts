// Everything the student portal reads. Each query starts from the signed-in student's own enrolments.
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { accountOf } from "./accounts";
import { db, schema } from "./db";
import { modulesOf, summariesFor } from "./register";

export async function enrolmentsOf(studentId: number) {
  const { enrollments: e, courses: c, batches: b } = schema;
  return db()
    .select({ id: e.id, batchId: e.batchId, course: c.name, slug: c.slug, track: c.track, batch: b })
    .from(e)
    .innerJoin(c, eq(c.id, e.courseId))
    .leftJoin(b, eq(b.id, e.batchId))
    .where(eq(e.studentId, studentId))
    .orderBy(asc(e.id));
}

export async function overviewOf(studentId: number) {
  const mine = await enrolmentsOf(studentId);
  const ids = mine.map((m) => m.id);
  const batchIds = mine.flatMap((m) => (m.batchId ? [m.batchId] : []));
  const { receipts: r, batchModules: m } = schema;
  const [accounts, presence, receipts, progress] = await Promise.all([
    Promise.all(ids.map((id) => accountOf(db(), id))),
    summariesFor(ids),
    ids.length ? db().select().from(r).where(inArray(r.enrollmentId, ids)).orderBy(desc(r.id)) : Promise.resolve([]),
    batchIds.length ? db().select().from(m).where(inArray(m.batchId, batchIds)) : Promise.resolve([]),
  ]);
  return mine.map((e, i) => ({
    ...e,
    account: accounts[i],
    attendance: presence.get(e.id)!,
    receipts: receipts.filter((x) => x.enrollmentId === e.id && !x.cancelledAt),
    modules: modulesOf(e.slug).map((name) => ({ name, progress: progress.find((p) => p.batchId === e.batchId && p.name === name) })),
  }));
}

/** Assignments of the student's current batches, with their own submission if any. */
export async function assignmentsOf(studentId: number, assignmentId?: number) {
  const { assignments: a, submissions: s, enrollments: e, courses: c } = schema;
  return db()
    .select({ a, s, enrollmentId: e.id, course: c.name })
    .from(e)
    .innerJoin(c, eq(c.id, e.courseId))
    .innerJoin(a, eq(a.batchId, e.batchId))
    .leftJoin(s, and(eq(s.assignmentId, a.id), eq(s.enrollmentId, e.id)))
    .where(and(eq(e.studentId, studentId), assignmentId ? eq(a.id, assignmentId) : undefined))
    .orderBy(desc(a.dueOn), desc(a.id));
}

export function workState(s: { status: string; marks: number | null } | null, dueOn: string, total: number, today: string) {
  if (!s) return today > dueOn ? "Not submitted (late)" : "Pending";
  if (s.status === "checked") return `Checked: ${s.marks}/${total}`;
  return s.status === "resubmit" ? "Do it again" : "Waiting for marks";
}
