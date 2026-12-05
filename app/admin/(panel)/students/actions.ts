"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, like, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { amount, audit, id, optional, optionalDate, parse, required, today, type FormState } from "@/lib/admin/util";

const person = {
  name: required("Student name"),
  fatherName: required("Father's / guardian's name"),
  gender: z.enum(["male", "female"], { error: "Choose gender" }),
  phone: required("Mobile number"),
  whatsapp: optional,
  cnic: optional,
  dob: optionalDate,
  email: optional,
  address: optional,
  city: optional,
  qualification: optional,
  emergencyName: optional,
  emergencyPhone: optional,
  notes: optional,
};

const enrolment = {
  courseId: z.coerce.number({ error: "Choose a course" }).int().positive("Choose a course"),
  batchId: z.preprocess((v) => (v ? Number(v) : null), z.number().int().positive().nullable()),
  admittedOn: z.iso.date("Admission date is required"),
  admissionFee: amount("Admission fee"),
  courseFee: amount("Course fee"),
  discount: amount("Discount"),
  discountReason: optional,
  installments: z.coerce.number().int().min(1, "At least 1 instalment").max(36),
};

type Enrolment = z.infer<z.ZodObject<typeof enrolment>>;
type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

class Rejected extends Error {}

/** Checks the course, batch, seats and discount, then writes the enrolment. */
async function enrol(tx: Tx, user: { id: number; instituteId: number }, studentId: number, gender: "male" | "female", e: Enrolment) {
  const { courses, batches, enrollments, students } = schema;
  const [course] = await tx.select().from(courses).where(and(eq(courses.id, e.courseId), eq(courses.instituteId, user.instituteId)));
  if (!course) throw new Rejected("Course not found.");
  if (e.discount > e.courseFee + e.admissionFee) throw new Rejected("Discount is more than the fee.");
  if (e.discount > 0 && !e.discountReason) throw new Rejected("Write the reason for the discount.");

  const [twice] = await tx.select({ n: count() }).from(enrollments).where(and(eq(enrollments.studentId, studentId), eq(enrollments.courseId, e.courseId)));
  if (twice.n) throw new Rejected("This student is already enrolled on this course.");

  if (e.batchId) {
    // Lock the batch row so two admissions cannot take the last seat together.
    const [batch] = await tx.select().from(batches).where(and(eq(batches.id, e.batchId), eq(batches.instituteId, user.instituteId))).for("update");
    if (!batch || batch.courseId !== e.courseId) throw new Rejected("That batch is not for this course.");
    if (batch.status === "finished") throw new Rejected("That batch has finished.");
    if ((batch.gender === "men") !== (gender === "male")) throw new Rejected(`That is a ${batch.gender}'s batch.`);
    const [taken] = await tx
      .select({ n: count() })
      .from(enrollments)
      .innerJoin(students, eq(students.id, enrollments.studentId))
      .where(and(eq(enrollments.batchId, batch.id), ne(students.status, "dropped")));
    if (taken.n >= batch.seats) throw new Rejected("That batch is full.");
  }

  await tx.insert(enrollments).values({ ...e, studentId, instituteId: user.instituteId, feeSetBy: user.id });
}

export async function admit(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const inquiry = z.preprocess((v) => (v ? Number(v) : null), z.number().int().positive().nullable());
  const { data, error } = parse(z.object({ ...person, ...enrolment, inquiryId: inquiry }), form);
  if (!data) return { error };
  const { inquiryId, courseId, batchId, admittedOn, admissionFee, courseFee, discount, discountReason, installments, ...details } = data;
  const e = { courseId, batchId, admittedOn, admissionFee, courseFee, discount, discountReason, installments };

  let studentId = 0;
  try {
    await db().transaction(async (tx) => {
      const { students, institutes, applications } = schema;
      // One admission at a time per institute, so roll numbers never repeat.
      await tx.execute(sql`select pg_advisory_xact_lock(7001, ${user.instituteId})`);
      const [inst] = await tx.select().from(institutes).where(eq(institutes.id, user.instituteId));
      const prefix = `${inst.rollPrefix}-${today().slice(0, 4)}-`;
      const [last] = await tx
        .select({ n: sql<number>`coalesce(max(substring(${students.rollNo} from '[0-9]+$')::int), 0)` })
        .from(students)
        .where(and(eq(students.instituteId, user.instituteId), like(students.rollNo, `${prefix}%`)));
      const rollNo = prefix + String(Number(last.n) + 1).padStart(4, "0");

      const [row] = await tx.insert(students).values({ ...details, rollNo, instituteId: user.instituteId }).returning({ id: students.id });
      studentId = row.id;
      await enrol(tx, user, studentId, details.gender, e);
      if (inquiryId) {
        await tx
          .update(applications)
          .set({ status: "admitted", studentId })
          .where(and(eq(applications.id, inquiryId), eq(applications.instituteId, user.instituteId)));
      }
    });
  } catch (err) {
    if (err instanceof Rejected) return { error: err.message };
    throw err;
  }
  await audit(user, "admit", "student", studentId, e);
  redirect(`/admin/students/${studentId}`);
}

export async function updateStudent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ ...person, id, status: z.enum(["active", "frozen", "completed", "dropped"]) }), form);
  if (!data) return { error };
  const { id: studentId, ...values } = data;
  const s = schema.students;
  await db().update(s).set(values).where(and(eq(s.id, studentId), eq(s.instituteId, user.instituteId)));
  await audit(user, "update", "student", studentId, { status: values.status });
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Saved." };
}

export async function addEnrolment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ ...enrolment, studentId: id }), form);
  if (!data) return { error };
  const { studentId, ...e } = data;
  const s = schema.students;
  const [student] = await db().select().from(s).where(and(eq(s.id, studentId), eq(s.instituteId, user.instituteId)));
  if (!student) return { error: "Student not found." };
  try {
    await db().transaction((tx) => enrol(tx, user, studentId, student.gender, e));
  } catch (err) {
    if (err instanceof Rejected) return { error: err.message };
    throw err;
  }
  await audit(user, "enrol", "student", studentId, e);
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Course added." };
}
