"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, like, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { issueReceipt, Rejected, writeSchedule, type Tx } from "@/lib/admin/accounts";
import { personColumns } from "@/lib/admin/admission";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { methods, schedule } from "@/lib/admin/fees";
import { temporaryPassword } from "@/lib/admin/student-auth";
import { amount, audit, id, optional, optionalDate, optionalEmail, parse, required, rupees, today, type FormState } from "@/lib/admin/util";
import { hashPassword } from "@/lib/server/password";

const tick = z.preprocess((v) => v === "on", z.boolean());

const person = {
  name: required("Student name"),
  fatherName: required("Father's / guardian's name"),
  gender: z.enum(["male", "female"], { error: "Choose gender" }),
  phone: required("Mobile number"),
  whatsapp: optional,
  cnic: optional,
  dob: optionalDate,
  email: optionalEmail,
  address: optional,
  city: optional,
  qualification: optional,
  emergencyName: optional,
  emergencyPhone: optional,
  notes: optional,
  experience: optional,
  occupation: optional,
  goal: optional,
  heardFrom: optional,
  // The academic table and the ticked papers arrive as separate fields; personColumns() folds them.
  acad0_board: optional, acad0_year: optional, acad0_marks: optional,
  acad1_board: optional, acad1_year: optional, acad1_marks: optional,
  acad2_board: optional, acad2_year: optional, acad2_marks: optional,
  doc_photos: tick, doc_cnic: tick, doc_guardianCnic: tick, doc_certificate: tick,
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
  /** Money handed over at the counter together with the form. It becomes the first receipt. */
  paidNow: amount("Received now"),
  method: z.preprocess((v) => v || "Cash", z.enum(methods)),
  txnRef: optional,
};

type Enrolment = z.infer<z.ZodObject<typeof enrolment>>;

/** The email is the portal login, so it must belong to one student only. */
async function emailTaken(email: string | null, studentId = 0) {
  if (!email) return false;
  const s = schema.students;
  const [row] = await db().select({ id: s.id }).from(s).where(and(sql`lower(${s.email}) = ${email}`, ne(s.id, studentId)));
  return Boolean(row);
}
const emailError = { error: "Another student already uses this email." };

/** Throws when the batch is wrong for this course or student, or has no seat. */
async function checkBatch(tx: Tx, instituteId: number, batchId: number, courseId: number, gender: "male" | "female") {
  const { batches, enrollments, students } = schema;
  // Lock the batch row so two admissions cannot take the last seat together.
  const [batch] = await tx.select().from(batches).where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId))).for("update");
  if (!batch || batch.courseId !== courseId) throw new Rejected("That batch is not for this course.");
  if (batch.status === "finished") throw new Rejected("That batch has finished.");
  if ((batch.gender === "men") !== (gender === "male")) throw new Rejected(`That is a ${batch.gender}'s batch.`);
  const [taken] = await tx
    .select({ n: count() })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .where(and(eq(enrollments.batchId, batch.id), ne(students.status, "dropped")));
  if (taken.n >= batch.seats) throw new Rejected("That batch is full.");
}

/** Checks the course, batch, seats and discount, then writes the enrolment and its fee schedule. Returns the receipt id when money was taken, else 0. */
async function enrol(tx: Tx, user: { id: number; instituteId: number }, studentId: number, gender: "male" | "female", { paidNow, method, txnRef, ...e }: Enrolment) {
  const { courses, enrollments } = schema;
  const [course] = await tx.select().from(courses).where(and(eq(courses.id, e.courseId), eq(courses.instituteId, user.instituteId)));
  if (!course) throw new Rejected("Course not found.");
  if (e.discount > e.courseFee + e.admissionFee) throw new Rejected("Discount is more than the fee.");
  if (e.discount > 0 && !e.discountReason) throw new Rejected("Write the reason for the discount.");
  const total = schedule({ ...e }).reduce((n, l) => n + l.amount, 0);
  if (paidNow > total) throw new Rejected(`Received amount is more than the total fee of ${rupees(total)}.`);

  const [twice] = await tx.select({ n: count() }).from(enrollments).where(and(eq(enrollments.studentId, studentId), eq(enrollments.courseId, e.courseId)));
  if (twice.n) throw new Rejected("This student is already enrolled on this course.");

  if (e.batchId) await checkBatch(tx, user.instituteId, e.batchId, e.courseId, gender);

  const [row] = await tx.insert(enrollments).values({ ...e, studentId, instituteId: user.instituteId, feeSetBy: user.id }).returning();
  await writeSchedule(tx, row);
  if (!paidNow) return 0;
  return issueReceipt(tx, user, { enrollmentId: row.id, amount: paidNow, method, txnRef, paidOn: today(), remarks: "Received at admission" });
}

export async function admit(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const inquiry = z.preprocess((v) => (v ? Number(v) : null), z.number().int().positive().nullable());
  const { data, error } = parse(z.object({ ...person, ...enrolment, inquiryId: inquiry }), form);
  if (!data) return { error };
  const { inquiryId, courseId, batchId, admittedOn, admissionFee, courseFee, discount, discountReason, installments, paidNow, method, txnRef, ...fields } = data;
  const e = { courseId, batchId, admittedOn, admissionFee, courseFee, discount, discountReason, installments, paidNow, method, txnRef };
  const details = personColumns(fields);

  if (await emailTaken(details.email)) return emailError;

  let studentId = 0;
  let receiptId = 0;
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
      receiptId = await enrol(tx, user, studentId, details.gender, e);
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
  if (receiptId) {
    await audit(user, "payment", "receipt", receiptId, { amount: paidNow, method, paidOn: today(), at: "admission" });
    // The receipt is what the student is waiting for at the counter. It links back to the student.
    redirect(`/admin/receipts/${receiptId}`);
  }
  redirect(`/admin/students/${studentId}`);
}

export async function updateStudent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ ...person, id, status: z.enum(["active", "frozen", "completed", "dropped"]) }), form);
  if (!data) return { error };
  const { id: studentId, ...fields } = data;
  const values = personColumns(fields);
  const s = schema.students;
  const mine = and(eq(s.id, studentId), eq(s.instituteId, user.instituteId));
  const [was] = await db().select({ email: s.email }).from(s).where(mine);
  if (!was) return { error: "Student not found." };
  if (await emailTaken(values.email, studentId)) return emailError;
  await db().update(s).set(values).where(mine);
  // A changed login or a dropped student is signed out of the portal at once.
  if (was.email?.toLowerCase() !== values.email || values.status === "dropped") {
    await db().delete(schema.studentSessions).where(eq(schema.studentSessions.studentId, studentId));
  }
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
  let receiptId = 0;
  try {
    receiptId = await db().transaction((tx) => enrol(tx, user, studentId, student.gender, e));
  } catch (err) {
    if (err instanceof Rejected) return { error: err.message };
    throw err;
  }
  await audit(user, "enrol", "student", studentId, e);
  if (receiptId) {
    await audit(user, "payment", "receipt", receiptId, { amount: e.paidNow, method: e.method, paidOn: today(), at: "admission" });
    redirect(`/admin/receipts/${receiptId}`);
  }
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Course added." };
}

export async function changeBatch(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ enrollmentId: id, batchId: enrolment.batchId }), form);
  if (!data) return { error };
  const { enrollments: e, students: s } = schema;
  let studentId = 0;
  try {
    await db().transaction(async (tx) => {
      const [row] = await tx
        .select({ e, gender: s.gender })
        .from(e)
        .innerJoin(s, eq(s.id, e.studentId))
        .where(and(eq(e.id, data.enrollmentId), eq(e.instituteId, user.instituteId)));
      if (!row) throw new Rejected("Enrolment not found.");
      studentId = row.e.studentId;
      if (data.batchId === row.e.batchId) return;
      if (data.batchId) await checkBatch(tx, user.instituteId, data.batchId, row.e.courseId, row.gender);
      await tx.update(e).set({ batchId: data.batchId }).where(eq(e.id, row.e.id));
    });
  } catch (err) {
    if (err instanceof Rejected) return { error: err.message };
    throw err;
  }
  await audit(user, "batch", "enrollment", data.enrollmentId, { batchId: data.batchId });
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Batch saved." };
}

/** Gives the student a new temporary password. It is shown once and only its hash is stored. */
export async function givePortalAccess(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ studentId: id, step: z.enum(["issue", "disable"]) }), form);
  if (!data) return { error };
  const { students: s, studentAccounts: a, studentSessions: t } = schema;
  const [student] = await db().select().from(s).where(and(eq(s.id, data.studentId), eq(s.instituteId, user.instituteId)));
  if (!student) return { error: "Student not found." };

  let message = "Portal access turned off.";
  if (data.step === "issue") {
    if (!student.email) return { error: "Add the student's email under Details first." };
    if (student.status === "dropped") return { error: "A dropped student cannot have portal access." };
    const password = temporaryPassword();
    const values = { passwordHash: await hashPassword(password), mustChange: true, active: true, updatedAt: new Date() };
    await db().insert(a).values({ ...values, studentId: student.id }).onConflictDoUpdate({ target: a.studentId, set: values });
    message = `Temporary password: ${password} (shown only now). Login: ${student.email} at /student/login`;
  } else {
    await db().update(a).set({ active: false, updatedAt: new Date() }).where(eq(a.studentId, student.id));
  }
  await db().delete(t).where(eq(t.studentId, student.id));
  await audit(user, `portal-${data.step}`, "student", student.id);
  revalidatePath(`/admin/students/${student.id}`);
  return { ok: message };
}
