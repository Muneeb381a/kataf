// Database sessions. Every admin page and every server action must call requireUser():
// layouts do not re-run on navigation, and actions can be called directly.
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "./db";

const COOKIE = "ak_session";
const DAYS = 7;
const sha = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);
  await db().insert(schema.sessions).values({ tokenHash: sha(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha(token)));
  jar.delete(COOKIE);
}

export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { users, sessions } = schema;
  const [user] = await db()
    .select({ id: users.id, name: users.name, role: users.role, instituteId: users.instituteId })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)));
  return user ?? null;
});

/** Any signed-in user, teachers included. Only the /teacher pages use this. */
export async function requireMember(loginPage = "/teacher/login") {
  const user = await currentUser();
  if (!user) redirect(loginPage);
  return user;
}

/** Office staff only. Teachers must never reach fees, students or settings. */
export async function requireUser(role?: "admin") {
  const user = await requireMember("/admin/login");
  if (user.role === "teacher") redirect("/teacher");
  if (role && user.role !== role) redirect("/admin");
  return user;
}

export const homeFor = (role: string) => (role === "teacher" ? "/teacher" : "/admin");
