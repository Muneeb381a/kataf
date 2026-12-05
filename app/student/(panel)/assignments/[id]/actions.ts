"use server";

import { revalidatePath } from "next/cache";
import { eq, ne, and } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/admin/db";
import { assignmentsOf } from "@/lib/admin/portal";
import { requireStudent } from "@/lib/admin/student-auth";
import { id, optional, optionalLink, parse, today, type FormState } from "@/lib/admin/util";

export async function submitWork(_: FormState, form: FormData): Promise<FormState> {
  const student = await requireStudent();
  const { data, error } = parse(z.object({ assignmentId: id, link: optionalLink, note: optional }), form);
  if (!data) return { error };
  if (!data.link) return { error: "Paste the link to your work." };
  // Found only if it belongs to one of this student's own batches.
  const [row] = await assignmentsOf(student.id, data.assignmentId);
  if (!row) return { error: "Assignment not found." };
  if (row.s?.status === "checked") return { error: "This work has already been checked." };

  const s = schema.submissions;
  const values = { link: data.link, note: data.note, submittedAt: new Date(), late: today() > row.a.dueOn, status: "submitted" as const };
  const saved = await db()
    .insert(s)
    .values({ ...values, assignmentId: row.a.id, enrollmentId: row.enrollmentId })
    // The condition closes the gap where the teacher marks it while the student is sending again.
    .onConflictDoUpdate({ target: [s.assignmentId, s.enrollmentId], set: values, setWhere: and(ne(s.status, "checked"), eq(s.assignmentId, row.a.id)) })
    .returning({ id: s.id });
  if (!saved.length) return { error: "This work has already been checked." };
  revalidatePath(`/student/assignments/${row.a.id}`);
  return { ok: values.late ? "Submitted (after the due date)." : "Submitted." };
}
