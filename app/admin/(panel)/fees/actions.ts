"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { accountOf, paidFor, writeSchedule, type Tx } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { methods, schedule } from "@/lib/admin/fees";
import { amount, audit, id, optional, optionalDate, parse, required, rupees, today, type FormState } from "@/lib/admin/util";

class Rejected extends Error {}

/** Locks the enrolment so two payments or fee changes on it cannot run at once. */
async function lockEnrolment(tx: Tx, instituteId: number, enrollmentId: number) {
  const e = schema.enrollments;
  const [row] = await tx.select().from(e).where(and(eq(e.id, enrollmentId), eq(e.instituteId, instituteId))).for("update");
  if (!row) throw new Rejected("Enrolment not found.");
  return row;
}

async function guard(work: () => Promise<void>): Promise<FormState | null> {
  try {
    await work();
    return null;
  } catch (err) {
    if (err instanceof Rejected) return { error: err.message };
    throw err;
  }
}

const positive = (label: string) => amount(label).refine((n) => n > 0, `${label} must be more than zero`);

export async function receivePayment(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ enrollmentId: id, amount: positive("Amount"), method: z.enum(methods), txnRef: optional, paidOn: optionalDate, remarks: optional }),
    form,
  );
  if (!data) return { error };
  if (data.method !== "Cash" && !data.txnRef) return { error: "Enter the transaction ID for this payment." };
  // Only an admin may enter a payment under an earlier date (for example from the paper receipt book).
  const paidOn = (user.role === "admin" && data.paidOn) || today();
  if (paidOn > today()) return { error: "Payment date cannot be in the future." };

  let receiptId = 0;
  const failed = await guard(() =>
    db().transaction(async (tx) => {
      const r = schema.receipts;
      await lockEnrolment(tx, user.instituteId, data.enrollmentId);
      const before = await accountOf(tx, data.enrollmentId);
      if (data.amount > before.balance) throw new Rejected(`Only ${rupees(before.balance)} is left to pay.`);

      // One receipt number at a time per institute, so numbers have no repeats or gaps.
      await tx.execute(sql`select pg_advisory_xact_lock(7002, ${user.instituteId})`);
      const [last] = await tx.select({ n: sql<number>`coalesce(max(${r.number}), 0)` }).from(r).where(eq(r.instituteId, user.instituteId));
      const [row] = await tx
        .insert(r)
        .values({ ...data, paidOn, number: Number(last.n) + 1, instituteId: user.instituteId, receivedBy: user.id, balanceAfter: before.balance - data.amount })
        .returning({ id: r.id });
      receiptId = row.id;
      const after = await accountOf(tx, data.enrollmentId);
      await tx.update(r).set({ nextDueOn: after.next?.dueOn ?? null }).where(eq(r.id, row.id));
    }),
  );
  if (failed) return failed;
  await audit(user, "payment", "receipt", receiptId, { amount: data.amount, method: data.method, paidOn });
  redirect(`/admin/receipts/${receiptId}`);
}

export async function addCharge(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ enrollmentId: id, kind: z.enum(["certificate", "other"]), label: required("Description"), amount: positive("Amount"), dueOn: z.iso.date("Due date is required") }),
    form,
  );
  if (!data) return { error };
  let studentId = 0;
  const failed = await guard(() =>
    db().transaction(async (tx) => {
      studentId = (await lockEnrolment(tx, user.instituteId, data.enrollmentId)).studentId;
      await tx.insert(schema.charges).values({ ...data, manual: true, instituteId: user.instituteId });
    }),
  );
  if (failed) return failed;
  await audit(user, "charge", "enrollment", data.enrollmentId, data);
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Charge added." };
}

export async function changeFee(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(
    z.object({
      enrollmentId: id,
      admissionFee: amount("Admission fee"),
      courseFee: amount("Course fee"),
      discount: amount("Discount"),
      installments: z.coerce.number().int().min(1, "At least 1 instalment").max(36),
      discountReason: optional,
      reason: required("Reason for the change"),
    }),
    form,
  );
  if (!data) return { error };
  const { enrollmentId, reason, ...fee } = data;
  if (fee.discount > fee.courseFee + fee.admissionFee) return { error: "Discount is more than the fee." };
  if (fee.discount > 0 && !fee.discountReason) return { error: "Write the reason for the discount." };

  let studentId = 0;
  let old = {};
  const failed = await guard(() =>
    db().transaction(async (tx) => {
      const e = schema.enrollments;
      const was = await lockEnrolment(tx, user.instituteId, enrollmentId);
      studentId = was.studentId;
      old = { admissionFee: was.admissionFee, courseFee: was.courseFee, discount: was.discount, installments: was.installments };

      const c = schema.charges;
      const manual = (await tx.select().from(c).where(and(eq(c.enrollmentId, enrollmentId), eq(c.manual, true)))).reduce((n, l) => n + l.amount, 0);
      const total = schedule({ ...was, ...fee }).reduce((n, l) => n + l.amount, manual);
      const paid = await paidFor(tx, enrollmentId);
      if (total < paid) throw new Rejected(`${rupees(paid)} is already paid. The new total cannot be less.`);

      const [row] = await tx.update(e).set({ ...fee, feeSetBy: user.id }).where(eq(e.id, enrollmentId)).returning();
      await writeSchedule(tx, row);
    }),
  );
  if (failed) return failed;
  await audit(user, "fee-change", "enrollment", enrollmentId, { reason, old, new: fee });
  revalidatePath(`/admin/students/${studentId}`);
  return { ok: "Fee updated." };
}

/** Office staff ask for a cancellation; an admin approves it (or cancels directly). */
export async function cancelReceipt(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ id, step: z.enum(["request", "approve", "reject"]), reason: optional }), form);
  if (!data) return { error };
  if (data.step !== "request" && user.role !== "admin") return { error: "Only an admin can decide this." };

  const r = schema.receipts;
  const open = and(eq(r.id, data.id), eq(r.instituteId, user.instituteId), isNull(r.cancelledAt));
  const [row] = await db().select().from(r).where(open);
  if (!row) return { error: "Receipt not found or already cancelled." };
  const reason = data.reason ?? row.cancelReason;
  if (data.step !== "reject" && !reason) return { error: "Write why this receipt is being cancelled." };

  const change =
    data.step === "request"
      ? { cancelRequestedBy: user.id, cancelReason: reason }
      : data.step === "approve"
        ? { cancelledBy: user.id, cancelledAt: new Date(), cancelReason: reason }
        : { cancelRequestedBy: null, cancelReason: null };
  await db().update(r).set(change).where(open);
  await audit(user, `cancel-${data.step}`, "receipt", data.id, { reason });
  revalidatePath(`/admin/receipts/${data.id}`);
  return { ok: data.step === "request" ? "Sent to the admin for approval." : data.step === "approve" ? "Receipt cancelled." : "Request rejected." };
}

export async function closeDay(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ day: z.iso.date("Choose a day"), countedCash: z.string().min(1, "Enter the counted cash"), note: optional }), form);
  if (!data) return { error };
  const counted = Number(data.countedCash);
  if (!Number.isInteger(counted) || counted < 0 || counted > 100_000_000) return { error: "Enter the counted cash as a whole number." };

  const r = schema.receipts;
  const [sum] = await db()
    .select({ n: sql<string>`coalesce(sum(${r.amount}), 0)` })
    .from(r)
    .where(and(eq(r.instituteId, user.instituteId), eq(r.paidOn, data.day), eq(r.method, "Cash"), isNull(r.cancelledAt)));
  // Cash paid out of the drawer the same day comes off what should be there.
  const x = schema.expenses;
  const [out] = await db()
    .select({ n: sql<string>`coalesce(sum(${x.amount}), 0)` })
    .from(x)
    .where(and(eq(x.instituteId, user.instituteId), eq(x.spentOn, data.day), eq(x.method, "Cash"), isNull(x.cancelledAt)));
  const expected = Number(sum.n) - Number(out.n);
  if (counted !== expected && !data.note) return { error: `Cash is ${counted < expected ? "short" : "over"} by ${rupees(Math.abs(counted - expected))}. Write a note to explain.` };
  const [row] = await db()
    .insert(schema.dayClosings)
    .values({ instituteId: user.instituteId, day: data.day, expectedCash: expected, countedCash: counted, note: data.note, closedBy: user.id })
    .returning({ id: schema.dayClosings.id });
  await audit(user, "close-day", "day_closing", row.id, { day: data.day, expected, counted });
  revalidatePath("/admin/fees/day");
  return { ok: "Day closed." };
}
