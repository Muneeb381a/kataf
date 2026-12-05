"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSession, destroySession, homeFor } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { parse, required, type FormState } from "@/lib/admin/util";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { limited } from "@/lib/server/rateLimit";

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited("login", ip, 10)) return { error: "Too many attempts. Try again in 10 minutes." };

  const { data, error } = parse(z.object({ username: required("Username"), password: z.string().min(1, "Password is required").max(200) }), form);
  if (!data) return { error };

  const [user] = await db().select().from(schema.users).where(eq(schema.users.username, data.username.toLowerCase()));
  // Hash even when the user does not exist, so timing does not reveal which usernames are real.
  const good = user ? await verifyPassword(data.password, user.passwordHash) : (await hashPassword(data.password), false);
  if (!user || !good || !user.active) return { error: "Wrong username or password." };

  await createSession(user.id);
  redirect(homeFor(user.role));
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
