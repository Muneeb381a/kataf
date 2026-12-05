"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { audit, id, parse, required, type FormState } from "@/lib/admin/util";
import { hashPassword } from "@/lib/server/password";

export async function addUser(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(
    z.object({
      name: required("Name"),
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, "Username: 3 to 30 letters, numbers, dot or dash"),
      password: z.string().min(10, "Password must be at least 10 characters").max(200),
      role: z.enum(["admin", "office", "teacher"]),
    }),
    form,
  );
  if (!data) return { error };
  const { password, ...values } = data;
  const [row] = await db()
    .insert(schema.users)
    .values({ ...values, passwordHash: await hashPassword(password), instituteId: user.instituteId })
    .onConflictDoNothing()
    .returning({ id: schema.users.id });
  if (!row) return { error: "That username is taken." };
  await audit(user, "create", "user", row.id, { role: values.role });
  revalidatePath("/admin/users");
  return { ok: "User added." };
}

export async function setUserActive(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ id, active: z.enum(["yes", "no"]) }), form);
  if (!data) return { error };
  if (data.id === user.id) return { error: "You cannot disable your own account." };
  const u = schema.users;
  const [row] = await db()
    .update(u)
    .set({ active: data.active === "yes" })
    .where(and(eq(u.id, data.id), eq(u.instituteId, user.instituteId)))
    .returning({ id: u.id });
  if (!row) return { error: "User not found." };
  if (data.active === "no") await db().delete(schema.sessions).where(eq(schema.sessions.userId, row.id));
  await audit(user, "active", "user", row.id, { active: data.active });
  revalidatePath("/admin/users");
  return { ok: "Saved." };
}
