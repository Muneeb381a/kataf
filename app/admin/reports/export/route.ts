import { and, asc, between, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { expensesBetween } from "@/lib/admin/money";
import { csv, monthOr, monthRange } from "@/lib/admin/report";
import { today } from "@/lib/admin/util";

export async function GET(request: NextRequest) {
  const user = await requireUser("admin");
  const query = request.nextUrl.searchParams;
  const type = query.get("type");
  const month = monthOr(query.get("month"), today().slice(0, 7));
  const { from, to } = monthRange(month);
  const { receipts: r, enrollments: e, students: s } = schema;

  let name: string;
  let body: string;
  if (type === "receipts") {
    const rows = await db()
      .select({ r, name: s.name, rollNo: s.rollNo })
      .from(r)
      .innerJoin(e, eq(e.id, r.enrollmentId))
      .innerJoin(s, eq(s.id, e.studentId))
      .where(and(eq(r.instituteId, user.instituteId), between(r.paidOn, from, to)))
      .orderBy(asc(r.number));
    name = `receipts-${month}`;
    body = csv(
      ["Receipt", "Date", "Roll no", "Student", "Method", "Transaction ID", "Amount", "Cancelled"],
      rows.map((x) => [receiptNo(x.r.number), x.r.paidOn, x.rollNo, x.name, x.r.method, x.r.txnRef, x.r.amount, x.r.cancelledAt ? "yes" : ""]),
    );
  } else if (type === "expenses") {
    const rows = await expensesBetween(user.instituteId, from, to);
    name = `expenses-${month}`;
    body = csv(
      ["Date", "Category", "Salary month", "Paid to", "Method", "Amount", "Note", "Entered by", "Cancelled"],
      rows.map(({ x, by }) => [x.spentOn, x.category, x.salaryMonth, x.payee, x.method, x.amount, x.note, by, x.cancelledAt ? "yes" : ""]),
    );
  } else if (type === "due") {
    name = `fee-balances-${today()}`;
    body = csv(
      ["Roll no", "Student", "Phone", "Course", "Next due", "Overdue", "Balance"],
      (await openAccounts(user.instituteId)).map((x) => [x.rollNo, x.name, x.phone, x.course, x.account.next?.dueOn ?? "", x.account.overdue, x.account.balance]),
    );
  } else if (type === "students") {
    const rows = await db().select().from(s).where(eq(s.instituteId, user.instituteId)).orderBy(asc(s.rollNo));
    name = `students-${today()}`;
    body = csv(
      ["Roll no", "Name", "Father's name", "Gender", "Phone", "Email", "City", "Status"],
      rows.map((x) => [x.rollNo, x.name, x.fatherName, x.gender, x.phone, x.email, x.city, x.status]),
    );
  } else {
    return new Response("Unknown report", { status: 404 });
  }

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
