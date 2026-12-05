import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "./db";
import { recordOf } from "./record";

export function asId(raw: string | number) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  return id;
}

/** The record, only if the enrolment belongs to this institute. For office pages. */
export async function recordFor(instituteId: number, rawId: string | number) {
  const e = schema.enrollments;
  const [mine] = await db().select({ id: e.id }).from(e).where(and(eq(e.id, asId(rawId)), eq(e.instituteId, instituteId)));
  const record = mine && (await recordOf(mine.id));
  if (!record) notFound();
  return record;
}
