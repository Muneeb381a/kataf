"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { audit, id, optional, optionalDate, parse, required, type FormState } from "@/lib/admin/util";

export async function addInquiry(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ name: required("Name"), phone: required("Phone"), course: required("Course"), sourcePage: required("Source"), city: optional, followUpOn: optionalDate, notes: optional }),
    form,
  );
  if (!data) return { error };
  const [row] = await db()
    .insert(schema.applications)
    .values({ ...data, instituteId: user.instituteId })
    .returning({ id: schema.applications.id });
  await audit(user, "create", "inquiry", row.id);
  revalidatePath("/admin/inquiries");
  return { ok: "Inquiry added." };
}

export async function updateInquiry(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ id, status: z.enum(["new", "contacted", "visit", "admitted", "lost"]), followUpOn: optionalDate, notes: optional }), form);
  if (!data) return { error };
  const { id: rowId, ...values } = data;
  const a = schema.applications;
  await db().update(a).set(values).where(and(eq(a.id, rowId), eq(a.instituteId, user.instituteId)));
  await audit(user, "update", "inquiry", rowId, values);
  revalidatePath("/admin/inquiries");
  return { ok: "Saved." };
}
