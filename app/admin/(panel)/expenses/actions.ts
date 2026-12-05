"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { methods } from "@/lib/admin/fees";
import { SALARY, categories } from "@/lib/admin/report";
import { amount, audit, id, optional, optionalDate, parse, required, rupees, today, type FormState } from "@/lib/admin/util";

const positive = amount("Amount").refine((n) => n > 0, "Amount must be more than zero");
const refresh = () => ["/admin/expenses", "/admin/salaries"].forEach((p) => revalidatePath(p));

export async function addExpense(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = parse(
    z.object({ category: z.enum(categories), payee: required("Paid to"), amount: positive, method: z.enum(methods), spentOn: optionalDate, note: optional }),
    form,
  );
  if (!data) return { error };
  // As with fee receipts, only an admin may enter an earlier date.
  const spentOn = (user.role === "admin" && data.spentOn) || today();
  if (spentOn > today()) return { error: "The date cannot be in the future." };
  const [row] = await db()
    .insert(schema.expenses)
    .values({ ...data, spentOn, instituteId: user.instituteId, createdBy: user.id })
    .returning({ id: schema.expenses.id });
  await audit(user, "expense", "expense", row.id, { ...data, spentOn });
  refresh();
  return { ok: "Saved." };
}

export async function cancelExpense(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ id, reason: required("Reason") }), form);
  if (!data) return { error };
  const x = schema.expenses;
  const [row] = await db()
    .update(x)
    .set({ cancelledBy: user.id, cancelledAt: new Date(), cancelReason: data.reason })
    .where(and(eq(x.id, data.id), eq(x.instituteId, user.instituteId), isNull(x.cancelledAt)))
    .returning({ id: x.id });
  if (!row) return { error: "Entry not found or already cancelled." };
  await audit(user, "cancel", "expense", row.id, { reason: data.reason });
  refresh();
  return { ok: "Cancelled." };
}

const staffShape = { name: required("Name"), job: required("Job"), phone: optional, monthlySalary: amount("Monthly salary") };

export async function addStaff(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object(staffShape), form);
  if (!data) return { error };
  const [row] = await db().insert(schema.staff).values({ ...data, instituteId: user.instituteId }).returning({ id: schema.staff.id });
  await audit(user, "create", "staff", row.id, data);
  refresh();
  return { ok: "Added." };
}

export async function updateStaff(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(z.object({ ...staffShape, id, active: z.enum(["yes", "no"]) }), form);
  if (!data) return { error };
  const { id: staffId, active, ...rest } = data;
  const s = schema.staff;
  const [row] = await db()
    .update(s)
    .set({ ...rest, active: active === "yes" })
    .where(and(eq(s.id, staffId), eq(s.instituteId, user.instituteId)))
    .returning({ id: s.id });
  if (!row) return { error: "Not found." };
  await audit(user, "update", "staff", row.id, data);
  refresh();
  return { ok: "Saved." };
}

export async function paySalary(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("admin");
  const { data, error } = parse(
    z.object({ staffId: id, salaryMonth: z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/, "Choose a month"), amount: positive, method: z.enum(methods), note: optional }),
    form,
  );
  if (!data) return { error };
  if (data.salaryMonth > today().slice(0, 7)) return { error: "Salary cannot be paid for a coming month." };

  const { staff: s, expenses: x } = schema;
  const result = await db().transaction(async (tx) => {
    // The lock stops a double click from paying the same month twice.
    const [person] = await tx.select().from(s).where(and(eq(s.id, data.staffId), eq(s.instituteId, user.instituteId))).for("update");
    if (!person) return { error: "Staff member not found." };
    const [paid] = await tx
      .select({ n: sql<string>`coalesce(sum(${x.amount}), 0)` })
      .from(x)
      .where(and(eq(x.staffId, person.id), eq(x.salaryMonth, data.salaryMonth), isNull(x.cancelledAt)));
    const left = person.monthlySalary - Number(paid.n);
    if (data.amount > left) {
      return { error: left > 0 ? `Only ${rupees(left)} is left for that month. Enter a bonus as an "Other" expense.` : "That month is already paid in full." };
    }
    const [row] = await tx
      .insert(x)
      .values({ ...data, category: SALARY, payee: person.name, spentOn: today(), instituteId: user.instituteId, createdBy: user.id })
      .returning({ id: x.id });
    return { id: row.id };
  });
  if (!result.id) return { error: result.error };
  await audit(user, "salary", "expense", result.id, data);
  refresh();
  return { ok: "Salary recorded." };
}
