"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireMember, requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { batchFor, modulesOf, rosterOf } from "@/lib/admin/register";
import { earliestFor } from "@/lib/admin/window";
import { audit, id, optional, parse, today, type FormState } from "@/lib/admin/util";

export async function saveClass(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember();
  const { data, error } = parse(z.object({ batchId: id, heldOn: z.iso.date("Choose the class date"), topic: optional }), form);
  if (!data) return { error };
  const { batch } = await batchFor(user, data.batchId);
  if (data.heldOn > today()) return { error: "You cannot mark a future class." };
  if (user.role === "teacher") {
    if (batch.status === "finished") return { error: "This batch has finished. Ask the office." };
    if (data.heldOn < earliestFor(today())) return { error: "Older than 7 days. Ask the office to correct it." };
  }

  // Only students of this batch can be marked, whatever the form contains.
  const rows = (await rosterOf(batch.id)).flatMap((s) => {
    const status = z.enum(["present", "absent", "late", "leave"]).safeParse(form.get(`s_${s.enrollmentId}`));
    return status.success ? [{ enrollmentId: s.enrollmentId, status: status.data }] : [];
  });
  if (!rows.length) return { error: "There are no students to mark." };

  const { classSessions: c, attendance: a } = schema;
  let sessionId = 0;
  await db().transaction(async (tx) => {
    const values = { topic: data.topic, markedBy: user.id, updatedAt: new Date() };
    const [session] = await tx
      .insert(c)
      .values({ ...values, batchId: batch.id, heldOn: data.heldOn, instituteId: user.instituteId })
      .onConflictDoUpdate({ target: [c.batchId, c.heldOn], set: values })
      .returning({ id: c.id });
    sessionId = session.id;
    // Replace only the rows being sent, so a student who has since moved batch keeps their mark.
    for (const row of rows) {
      await tx
        .insert(a)
        .values({ ...row, sessionId })
        .onConflictDoUpdate({ target: [a.sessionId, a.enrollmentId], set: { status: row.status } });
    }
  });
  const absent = rows.filter((r) => r.status === "absent").length;
  await audit(user, "attendance", "class_session", sessionId, { heldOn: data.heldOn, marked: rows.length, absent });
  revalidatePath(`/teacher/batches/${batch.id}`);
  return { ok: `Saved: ${rows.length} students, ${absent} absent.` };
}

/** For a class entered on the wrong date. Office only. */
export async function removeClass(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ batchId: id, sessionId: id }), form);
  if (!data) return { error };
  const c = schema.classSessions;
  const [gone] = await db()
    .delete(c)
    .where(and(eq(c.id, data.sessionId), eq(c.batchId, data.batchId), eq(c.instituteId, user.instituteId)))
    .returning();
  if (!gone) return { error: "Class not found." };
  await audit(user, "delete", "class_session", gone.id, { heldOn: gone.heldOn, batchId: gone.batchId });
  revalidatePath(`/teacher/batches/${data.batchId}`);
  return { ok: "Class removed." };
}

export async function saveModule(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireMember();
  const link = z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || null : null),
    z.url({ protocol: /^https?$/, error: "The link must start with http:// or https://" }).max(500).nullable(),
  );
  const { data, error } = parse(z.object({ batchId: id, name: z.string().max(200), state: z.enum(["todo", "doing", "done"]), link }), form);
  if (!data) return { error };
  const { batch, slug } = await batchFor(user, data.batchId);
  if (!modulesOf(slug).includes(data.name)) return { error: "That module is not in this course." };

  const m = schema.batchModules;
  const [was] = await db().select().from(m).where(and(eq(m.batchId, batch.id), eq(m.name, data.name)));
  const values = {
    startedOn: data.state === "todo" ? null : (was?.startedOn ?? today()),
    doneOn: data.state === "done" ? (was?.doneOn ?? today()) : null,
    link: data.link,
    updatedBy: user.id,
  };
  await db()
    .insert(m)
    .values({ ...values, batchId: batch.id, name: data.name, instituteId: user.instituteId })
    .onConflictDoUpdate({ target: [m.batchId, m.name], set: values });
  revalidatePath(`/teacher/batches/${batch.id}`);
  return { ok: "Saved." };
}
