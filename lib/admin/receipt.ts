import { and, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { notFound } from "next/navigation";
import { db, schema } from "./db";

/** One receipt with everything printed on it, limited to the signed-in user's institute. */
export async function receiptById(instituteId: number, rawId: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const { receipts: r, enrollments: e, students: s, courses: c, batches: b, users: u } = schema;
  const canceller = alias(u, "canceller");
  const [row] = await db()
    .select({ r, student: s, course: c.name, batch: b.name, batchTime: b.time, receivedBy: u.name, cancelledBy: canceller.name })
    .from(r)
    .innerJoin(e, eq(e.id, r.enrollmentId))
    .innerJoin(s, eq(s.id, e.studentId))
    .innerJoin(c, eq(c.id, e.courseId))
    .leftJoin(b, eq(b.id, e.batchId))
    .innerJoin(u, eq(u.id, r.receivedBy))
    .leftJoin(canceller, eq(canceller.id, r.cancelledBy))
    .where(and(eq(r.id, id), eq(r.instituteId, instituteId)));
  if (!row) notFound();
  return row;
}
