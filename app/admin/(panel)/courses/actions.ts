"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { amount, audit, id, parse, type FormState } from "@/lib/admin/util";

export async function updateCourse(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ id, defaultFee: amount("Fee"), active: z.enum(["yes", "no"]) }), form);
  if (!data) return { error };
  const c = schema.courses;
  const values = { defaultFee: data.defaultFee || null, active: data.active === "yes" };
  await db().update(c).set(values).where(and(eq(c.id, data.id), eq(c.instituteId, user.instituteId)));
  await audit(user, "update", "course", data.id, values);
  revalidatePath("/admin/courses");
  return { ok: "Saved." };
}
