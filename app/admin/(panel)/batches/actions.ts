"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { audit, id, optional, optionalDate, parse, required, type FormState } from "@/lib/admin/util";

const status = z.enum(["upcoming", "running", "finished"]);

export async function addBatch(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({
      courseId: z.coerce.number().int().positive("Choose a course"),
      name: required("Batch name"),
      gender: z.enum(["men", "women"]),
      days: required("Days"),
      time: required("Time"),
      teacher: optional,
      room: optional,
      seats: z.coerce.number().int().min(1, "Seats must be at least 1").max(500),
      startsOn: optionalDate,
      status,
    }),
    form,
  );
  if (!data) return { error };
  const c = schema.courses;
  const [course] = await db().select({ id: c.id }).from(c).where(and(eq(c.id, data.courseId), eq(c.instituteId, user.instituteId)));
  if (!course) return { error: "Course not found." };
  const [row] = await db().insert(schema.batches).values({ ...data, instituteId: user.instituteId }).returning({ id: schema.batches.id });
  await audit(user, "create", "batch", row.id);
  revalidatePath("/admin/batches");
  return { ok: "Batch added." };
}

export async function setBatchStatus(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ id, status }), form);
  if (!data) return { error };
  const b = schema.batches;
  await db().update(b).set({ status: data.status }).where(and(eq(b.id, data.id), eq(b.instituteId, user.instituteId)));
  await audit(user, "status", "batch", data.id, { status: data.status });
  revalidatePath("/admin/batches");
  return { ok: "Saved." };
}
