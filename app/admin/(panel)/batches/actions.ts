"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { audit, id, optional, optionalDate, parse, required, type FormState } from "@/lib/admin/util";

const status = z.enum(["upcoming", "running", "finished"]);
const teacherId = z.preprocess((v) => (v ? Number(v) : null), z.number().int().positive().nullable());

const details = {
  name: required("Batch name"),
  days: required("Days"),
  time: required("Time"),
  teacher: optional,
  teacherId,
  room: optional,
  seats: z.coerce.number().int().min(1, "Seats must be at least 1").max(500),
  startsOn: optionalDate,
  status,
};

/** Only an active teacher account of this institute can be given a batch. */
async function isTeacher(instituteId: number, userId: number) {
  const u = schema.users;
  const [row] = await db()
    .select({ id: u.id })
    .from(u)
    .where(and(eq(u.id, userId), eq(u.instituteId, instituteId), eq(u.role, "teacher"), eq(u.active, true)));
  return Boolean(row);
}

export async function addBatch(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ courseId: z.coerce.number().int().positive("Choose a course"), gender: z.enum(["men", "women"]), ...details }),
    form,
  );
  if (!data) return { error };
  const c = schema.courses;
  const [course] = await db().select({ id: c.id }).from(c).where(and(eq(c.id, data.courseId), eq(c.instituteId, user.instituteId)));
  if (!course) return { error: "Course not found." };
  if (data.teacherId && !(await isTeacher(user.instituteId, data.teacherId))) return { error: "That is not an active teacher." };
  const [row] = await db().insert(schema.batches).values({ ...data, instituteId: user.instituteId }).returning({ id: schema.batches.id });
  await audit(user, "create", "batch", row.id);
  revalidatePath("/admin/batches");
  return { ok: "Batch added." };
}

export async function updateBatch(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ id, ...details }), form);
  if (!data) return { error };
  const { id: batchId, ...values } = data;
  const b = schema.batches;
  const [was] = await db().select().from(b).where(and(eq(b.id, batchId), eq(b.instituteId, user.instituteId)));
  if (!was) return { error: "Batch not found." };
  if (values.teacherId && values.teacherId !== was.teacherId && !(await isTeacher(user.instituteId, values.teacherId))) return { error: "That is not an active teacher." };
  await db().update(b).set(values).where(eq(b.id, batchId));
  await audit(user, "update", "batch", batchId, values);
  revalidatePath("/admin/batches");
  return { ok: "Saved." };
}
