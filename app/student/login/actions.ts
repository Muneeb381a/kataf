"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/admin/db";
import { createStudentSession, destroyStudentSession, requireStudent } from "@/lib/admin/student-auth";
import { parse, required, type FormState } from "@/lib/admin/util";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { limited } from "@/lib/server/rateLimit";

const password = z.string().min(1, "Password is required").max(200);

export async function studentLogin(_: FormState, form: FormData): Promise<FormState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const { data, error } = parse(z.object({ email: required("Email"), password }), form);
  if (!data) return { error };
  const email = data.email.toLowerCase();
  // Counted per account as well as per address: a computer lab shares one address.
  if (limited("student-login", `${ip}:${email}`, 10)) return { error: "Too many attempts. Try again in 10 minutes." };

  const { students: s, studentAccounts: a } = schema;
  const [row] = await db()
    .select({ id: s.id, hash: a.passwordHash, active: a.active })
    .from(a)
    .innerJoin(s, eq(s.id, a.studentId))
    .where(and(sql`lower(${s.email}) = ${email}`, ne(s.status, "dropped")));
  const good = row ? await verifyPassword(data.password, row.hash) : (await hashPassword(data.password), false);
  if (!row || !good || !row.active) return { error: "Wrong email or password." };

  await createStudentSession(row.id);
  redirect("/student");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const student = await requireStudent({ allowTemporary: true });
  const { data, error } = parse(z.object({ current: password, next: z.string().min(8, "The new password needs at least 8 characters").max(200), again: z.string() }), form);
  if (!data) return { error };
  if (data.next !== data.again) return { error: "The two new passwords do not match." };
  if (data.next === data.current) return { error: "Choose a password different from the current one." };
  if (limited("student-password", String(student.id), 10)) return { error: "Too many attempts. Try again in 10 minutes." };

  const a = schema.studentAccounts;
  const [account] = await db().select().from(a).where(eq(a.studentId, student.id));
  if (!(await verifyPassword(data.current, account.passwordHash))) return { error: "The current password is wrong." };
  await db().update(a).set({ passwordHash: await hashPassword(data.next), mustChange: false, updatedAt: new Date() }).where(eq(a.studentId, student.id));
  // Sign out every other device, then give this one a fresh session.
  await db().delete(schema.studentSessions).where(eq(schema.studentSessions.studentId, student.id));
  await createStudentSession(student.id);
  redirect("/student");
}

export async function studentLogout() {
  await destroyStudentSession();
  redirect("/student/login");
}
