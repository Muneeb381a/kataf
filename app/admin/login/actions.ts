"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSession, currentUser, destroySession, homeFor } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { parse, required, type FormState } from "@/lib/admin/util";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { limited } from "@/lib/server/rateLimit";

/** Each portal accepts only its own roles. The error is the same either way, so accounts are not revealed. */
async function signIn(form: FormData, allowed: string[]): Promise<FormState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const { data, error } = parse(z.object({ username: required("Username"), password: z.string().min(1, "Password is required").max(200) }), form);
  if (!data) return { error };
  // Counted per account as well as per address: a computer lab shares one address.
  if (limited("login", `${ip}:${data.username.toLowerCase()}`, 10)) return { error: "Too many attempts. Try again in 10 minutes." };

  const [user] = await db().select().from(schema.users).where(eq(schema.users.username, data.username.toLowerCase()));
  // Hash even when the user does not exist, so timing does not reveal which usernames are real.
  const good = user ? await verifyPassword(data.password, user.passwordHash) : (await hashPassword(data.password), false);
  if (!user || !good || !user.active || !allowed.includes(user.role)) return { error: "Wrong username or password." };

  await createSession(user.id);
  redirect(homeFor(user.role));
}

export async function login(_: FormState, form: FormData) {
  return signIn(form, ["admin", "office"]);
}

export async function teacherLogin(_: FormState, form: FormData) {
  return signIn(form, ["teacher"]);
}

export async function logout() {
  const user = await currentUser();
  await destroySession();
  redirect(user?.role === "teacher" ? "/teacher/login" : "/admin/login");
}
