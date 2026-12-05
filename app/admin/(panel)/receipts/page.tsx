import { and, count, desc, eq, ilike, isNotNull, isNull, or } from "drizzle-orm";
import { ReceiptsView } from "@/components/admin/ReceiptsView";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { rupees } from "@/lib/admin/util";

export default async function Receipts({ searchParams }: { searchParams: Promise<{ q?: string; pending?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80);
  const { receipts: r, enrollments: e, students: s } = schema;
  const number = Number(q?.replace(/^r-?/i, ""));
  const term = `%${q?.replace(/[%_\\]/g, "\\$&")}%`;
  const match = q
    ? or(ilike(s.name, term), ilike(s.rollNo, term), ilike(r.txnRef, term), Number.isInteger(number) && number > 0 && number < 1e9 ? eq(r.number, number) : undefined)
    : undefined;
  const rows = await db()
    .select({ r, name: s.name, rollNo: s.rollNo })
    .from(r)
    .innerJoin(e, eq(e.id, r.enrollmentId))
    .innerJoin(s, eq(s.id, e.studentId))
    .where(and(eq(r.instituteId, user.instituteId), match, sp.pending ? and(isNotNull(r.cancelRequestedBy), isNull(r.cancelledAt)) : undefined))
    .orderBy(desc(r.number))
    .limit(100);

  const [waiting] = await db()
    .select({ n: count() })
    .from(r)
    .where(and(eq(r.instituteId, user.instituteId), isNotNull(r.cancelRequestedBy), isNull(r.cancelledAt)));

  return (
    <ReceiptsView
      q={q ?? ""}
      pending={Boolean(sp.pending)}
      waiting={waiting.n}
      rows={rows.map((x) => ({
        id: x.r.id,
        no: receiptNo(x.r.number),
        date: x.r.paidOn,
        name: x.name,
        rollNo: x.rollNo,
        method: x.r.method,
        amount: rupees(x.r.amount),
        state: x.r.cancelledAt ? "cancelled" : x.r.cancelRequestedBy ? "requested" : "ok",
      }))}
    />
  );
}
