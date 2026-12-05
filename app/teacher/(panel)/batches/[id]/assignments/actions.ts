"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, max } from "drizzle-orm";
import { z } from "zod";
import { requireMember } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { batchFor, rosterOf } from "@/lib/admin/register";
import { audit, id, optional, optionalLink, parse, required, type FormState } from "@/lib/admin/util";

const details = {
  batchId: id,
  title: required("Title"),
  instructions: optional,
  link: optionalLink,
  dueOn: z.iso.date("Due date is required"),
  totalMarks: z.coerce.number().int().min(1, "Total marks must be at least 1").max(1000),
  isFinal: z.enum(["yes", "no"]).transform((v) => v === "yes"),
};

/** The assignment, only if it is in a batch this user may work on. */
async function assignmentFor(batchId: number, assignmentId: number) {
  const user = await requireMember();
  const { batch } = await batchFor(user, batchId);
  const a = schema.assignments;
  const [row] = await db().select().from(a).where(and(eq(a.id, assignmentId), eq(a.batchId, batch.id)));
  return { user, batch, assignment: row };
}

export async function addAssignment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember();
  const { data, error } = parse(z.object(details), form);
  if (!data) return { error };
  const { batch } = await batchFor(user, data.batchId);
  const [row] = await db()
    .insert(schema.assignments)
    .values({ ...data, batchId: batch.id, createdBy: user.id, instituteId: user.instituteId })
    .returning({ id: schema.assignments.id });
  await audit(user, "create", "assignment", row.id);
  revalidatePath(`/teacher/batches/${batch.id}`);
  return { ok: "Assignment given to the batch." };
}

export async function updateAssignment(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parse(z.object({ ...details, assignmentId: id }), form);
  if (!data) return { error };
  const { batchId, assignmentId, ...values } = data;
  const { user, assignment } = await assignmentFor(batchId, assignmentId);
  if (!assignment) return { error: "Assignment not found." };
  const s = schema.submissions;
  const [top] = await db().select({ n: max(s.marks) }).from(s).where(eq(s.assignmentId, assignmentId));
  if ((top.n ?? 0) > values.totalMarks) return { error: `A student already has ${top.n} marks.` };
  await db().update(schema.assignments).set(values).where(eq(schema.assignments.id, assignmentId));
  await audit(user, "update", "assignment", assignmentId, values);
  revalidatePath(`/teacher/batches/${batchId}/assignments/${assignmentId}`);
  return { ok: "Saved." };
}

export async function deleteAssignment(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parse(z.object({ batchId: id, assignmentId: id }), form);
  if (!data) return { error };
  const { user, assignment } = await assignmentFor(data.batchId, data.assignmentId);
  if (!assignment) return { error: "Assignment not found." };
  const s = schema.submissions;
  const [used] = await db().select({ n: count() }).from(s).where(eq(s.assignmentId, data.assignmentId));
  if (used.n) return { error: "Students have work on this, so it cannot be deleted." };
  await db().delete(schema.assignments).where(eq(schema.assignments.id, data.assignmentId));
  await audit(user, "delete", "assignment", data.assignmentId, { title: assignment.title });
  redirect(`/teacher/batches/${data.batchId}`);
}

export async function checkWork(_: FormState, form: FormData): Promise<FormState> {
  const { data, error } = parse(
    z.object({ batchId: id, assignmentId: id, enrollmentId: id, status: z.enum(["checked", "resubmit"]), marks: z.string(), feedback: optional }),
    form,
  );
  if (!data) return { error };
  const { user, batch, assignment } = await assignmentFor(data.batchId, data.assignmentId);
  if (!assignment) return { error: "Assignment not found." };
  if (!(await rosterOf(batch.id)).some((x) => x.enrollmentId === data.enrollmentId)) return { error: "That student is not in this batch." };

  let marks: number | null = null;
  if (data.status === "checked") {
    marks = data.marks.trim() === "" ? NaN : Number(data.marks);
    if (!Number.isInteger(marks) || marks < 0 || marks > assignment.totalMarks) return { error: `Marks must be 0 to ${assignment.totalMarks}.` };
  } else if (!data.feedback) {
    return { error: "Tell the student what to fix." };
  }
  const s = schema.submissions;
  const values = { status: data.status, marks, feedback: data.feedback, checkedBy: user.id, checkedAt: new Date() };
  const [row] = await db()
    .insert(s)
    .values({ ...values, assignmentId: assignment.id, enrollmentId: data.enrollmentId })
    .onConflictDoUpdate({ target: [s.assignmentId, s.enrollmentId], set: values })
    .returning({ id: s.id });
  await audit(user, "check", "submission", row.id, { marks, status: data.status });
  revalidatePath(`/teacher/batches/${batch.id}/assignments/${assignment.id}`);
  return { ok: "Saved." };
}
