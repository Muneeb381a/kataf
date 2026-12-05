// Student portal sessions: their own cookie and table, never mixed with staff sessions.
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, ne } from "drizzle-orm";
import { db, schema } from "./db";

const COOKIE = "ak_student";
const DAYS = 7;
const sha = (token: string) => createHash("sha256").update(token).digest("hex");

/** A password the office can read out: no 0/O or 1/l/I. */
export function temporaryPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => chars[randomInt(chars.length)]).join("");
}

export async function createStudentSession(studentId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);
  await db().insert(schema.studentSessions).values({ tokenHash: sha(token), studentId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroyStudentSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().delete(schema.studentSessions).where(eq(schema.studentSessions.tokenHash, sha(token)));
  jar.delete(COOKIE);
}

export const currentStudent = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { students: s, studentSessions: t, studentAccounts: a } = schema;
  const [row] = await db()
    .select({ id: s.id, name: s.name, rollNo: s.rollNo, instituteId: s.instituteId, mustChange: a.mustChange })
    .from(t)
    .innerJoin(s, eq(s.id, t.studentId))
    .innerJoin(a, eq(a.studentId, s.id))
    .where(and(eq(t.tokenHash, sha(token)), gt(t.expiresAt, new Date()), eq(a.active, true), ne(s.status, "dropped")));
  return row ?? null;
});

/** Every student page and action starts here, and filters its data by the returned id. */
export async function requireStudent({ allowTemporary = false } = {}) {
  const student = await currentStudent();
  if (!student) redirect("/student/login");
  if (student.mustChange && !allowTemporary) redirect("/student/password");
  return student;
}
