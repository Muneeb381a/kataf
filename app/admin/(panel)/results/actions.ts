"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { recordFor } from "@/lib/admin/own";
import { audit, id, optional, parse, required, today, type FormState } from "@/lib/admin/util";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // matches CODE_RE: no 0/O/1/I
const newCode = () => `KTF-${today().slice(0, 4)}-${Array.from({ length: 6 }, () => CHARS[randomInt(CHARS.length)]).join("")}`;

const refresh = (enrollmentId: number) => revalidatePath(`/admin/results/${enrollmentId}`);

export async function issueCertificate(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ enrollmentId: id, overrideReason: optional }), form);
  if (!data) return { error };
  // Rules are checked here on the server, never taken from the page.
  const record = await recordFor(user.instituteId, data.enrollmentId);
  if (record.certificate) return { error: "This student already has a certificate for the course." };
  let override: string | null = null;
  if (!record.eligible) {
    if (user.role !== "admin") return { error: "The student does not meet every rule yet." };
    if (!data.overrideReason) return { error: "Write why you are issuing it although a rule is not met." };
    override = data.overrideReason;
  }

  const [row] = await db()
    .insert(schema.certificates)
    .values({
      code: newCode(),
      studentName: record.student.name,
      course: record.course.name,
      issuedOn: today(),
      instituteId: user.instituteId,
      enrollmentId: record.e.id,
      issuedBy: user.id,
      overrideReason: override,
    })
    // Covers a double click (one live certificate per enrolment) and the very rare repeated code.
    .onConflictDoNothing()
    .returning({ id: schema.certificates.id, code: schema.certificates.code });
  if (!row) return { error: "Could not issue. Refresh the page and try again." };
  await audit(user, "issue", "certificate", row.id, { code: row.code, override });
  refresh(record.e.id);
  return { ok: `Issued ${row.code}.` };
}

export async function revokeCertificate(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ id, reason: required("Reason") }), form);
  if (!data) return { error };
  const k = schema.certificates;
  const [row] = await db()
    .update(k)
    .set({ revoked: true, revokedReason: data.reason })
    .where(and(eq(k.id, data.id), eq(k.instituteId, user.instituteId), eq(k.revoked, false)))
    .returning();
  if (!row) return { error: "Certificate not found or already revoked." };
  await audit(user, "revoke", "certificate", row.id, { reason: data.reason });
  if (row.enrollmentId) refresh(row.enrollmentId);
  return { ok: "Certificate revoked. The verify page now shows it as withdrawn." };
}

export async function startInternship(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ enrollmentId: id, role: required("Role"), mentor: required("Mentor"), startsOn: z.iso.date("Start date is required") }),
    form,
  );
  if (!data) return { error };
  const record = await recordFor(user.instituteId, data.enrollmentId);
  if (!record.certificate) return { error: "The internship follows the certificate. Issue that first." };
  const [row] = await db()
    .insert(schema.internships)
    .values({ ...data, instituteId: user.instituteId, createdBy: user.id })
    .onConflictDoNothing()
    .returning({ id: schema.internships.id });
  if (!row) return { error: "An internship already exists for this course." };
  await audit(user, "start", "internship", row.id);
  refresh(record.e.id);
  return { ok: "Internship started." };
}

async function ownInternship(instituteId: number, internshipId: number) {
  const n = schema.internships;
  const [row] = await db().select().from(n).where(and(eq(n.id, internshipId), eq(n.instituteId, instituteId)));
  return row;
}

export async function addInternshipNote(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ internshipId: id, kind: z.enum(["task", "feedback"]), text: required("Text") }), form);
  if (!data) return { error };
  const internship = await ownInternship(user.instituteId, data.internshipId);
  if (!internship) return { error: "Internship not found." };
  await db().insert(schema.internshipNotes).values({ ...data, createdBy: user.id });
  refresh(internship.enrollmentId);
  return { ok: "Added." };
}

export async function endInternship(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ internshipId: id, status: z.enum(["completed", "stopped"]), endsOn: z.iso.date("End date is required") }), form);
  if (!data) return { error };
  const internship = await ownInternship(user.instituteId, data.internshipId);
  if (!internship) return { error: "Internship not found." };
  if (internship.status !== "running") return { error: "This internship has already ended." };
  if (data.endsOn < internship.startsOn || data.endsOn > today()) return { error: "The end date must be between the start date and today." };
  await db().update(schema.internships).set({ status: data.status, endsOn: data.endsOn }).where(eq(schema.internships.id, internship.id));
  await audit(user, data.status, "internship", internship.id);
  refresh(internship.enrollmentId);
  return { ok: "Saved." };
}
