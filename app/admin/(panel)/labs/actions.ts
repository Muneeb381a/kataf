"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { audit, id, parse, required, type FormState } from "@/lib/admin/util";
import { labTracks } from "@/lib/db/schema";
import { levels, parseChecks } from "@/lib/labs";

const text = z.string().max(20_000).default("");
const shape = {
  track: z.enum(labTracks),
  title: required("Title"),
  level: z.enum(levels),
  hint: text,
  instructions: required("Instructions"),
  position: z.coerce.number().int().min(0).max(9999).default(0),
  starter: text,
  page: text,
  checks: text,
  setupSql: text,
  solutionSql: text,
  verifySql: text,
};

function rowOf(data: { checks: string; track: (typeof labTracks)[number] } & Record<string, unknown>) {
  const checks = parseChecks(data.checks);
  if (data.track === "sql" ? !String(data.solutionSql).trim() : checks.length === 0) {
    return { error: data.track === "sql" ? "Write the solution query: the student's answer is compared with it." : "Write at least one check, one per line: Label :: expression" };
  }
  return { checks };
}

export async function addExercise(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object(shape), form);
  if (!data) return { error };
  const made = rowOf(data);
  if ("error" in made) return { error: made.error };
  const [row] = await db()
    .insert(schema.labExercises)
    .values({ ...data, checks: made.checks, instituteId: user.instituteId, createdBy: user.id })
    .returning({ id: schema.labExercises.id });
  await audit(user, "create", "lab", row.id, { title: data.title, track: data.track });
  revalidatePath("/admin/labs");
  return { ok: "Exercise added." };
}

export async function updateExercise(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ ...shape, id, active: z.enum(["yes", "no"]) }), form);
  if (!data) return { error };
  const made = rowOf(data);
  if ("error" in made) return { error: made.error };
  const { id: exerciseId, active, ...rest } = data;
  const x = schema.labExercises;
  const [row] = await db()
    .update(x)
    .set({ ...rest, checks: made.checks, active: active === "yes" })
    .where(and(eq(x.id, exerciseId), eq(x.instituteId, user.instituteId)))
    .returning({ id: x.id });
  if (!row) return { error: "Exercise not found." };
  await audit(user, "update", "lab", row.id, { title: data.title, active });
  revalidatePath("/admin/labs");
  revalidatePath("/student/labs");
  return { ok: "Saved." };
}

/** The "Try" screen runs the same editor as students see, but nothing is stored. */
export async function tryOnly(): Promise<void> {
  await requireUser("admin");
}
