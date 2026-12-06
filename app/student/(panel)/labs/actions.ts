"use server";

import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/admin/db";
import { requireStudent } from "@/lib/admin/student-auth";

/**
 * Stores the student's last code. A solved exercise stays solved. This is practice: the checks run in the
 * student's own browser, so the result is a guide for the student and is never used for marks or certificates.
 */
export async function saveLab(exerciseId: number, code: string, passed: boolean): Promise<void> {
  const student = await requireStudent();
  if (!Number.isInteger(exerciseId) || exerciseId < 1 || exerciseId > 2_147_483_647 || typeof code !== "string") return;
  const { labExercises: x, labProgress: p } = schema;
  const [exercise] = await db().select({ id: x.id }).from(x).where(and(eq(x.id, exerciseId), eq(x.instituteId, student.instituteId), eq(x.active, true)));
  if (!exercise) return;
  const now = new Date();
  await db()
    .insert(p)
    .values({ studentId: student.id, exerciseId, code: code.slice(0, 20_000), passed, passedAt: passed ? now : null })
    .onConflictDoUpdate({
      target: [p.studentId, p.exerciseId],
      set: passed ? { code: code.slice(0, 20_000), passed: true, passedAt: now, updatedAt: now } : { code: code.slice(0, 20_000), updatedAt: now },
    });
}
