import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { db, schema } from "./db";
import { ledger, schedule } from "./fees";
import { today } from "./util";

export type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type Conn = Tx | ReturnType<typeof db>;

export async function paidFor(conn: Conn, enrollmentId: number) {
  const r = schema.receipts;
  const [row] = await conn
    .select({ n: sql<string>`coalesce(sum(${r.amount}), 0)` })
    .from(r)
    .where(and(eq(r.enrollmentId, enrollmentId), isNull(r.cancelledAt)));
  return Number(row.n);
}

export async function accountOf(conn: Conn, enrollmentId: number) {
  const c = schema.charges;
  const lines = await conn.select().from(c).where(eq(c.enrollmentId, enrollmentId)).orderBy(asc(c.dueOn), asc(c.id));
  return ledger(lines, await paidFor(conn, enrollmentId), today());
}

/** Rebuilds the admission and instalment lines from the agreed fee. Hand-added lines are kept. */
export async function writeSchedule(tx: Tx, e: typeof schema.enrollments.$inferSelect) {
  const c = schema.charges;
  await tx.delete(c).where(and(eq(c.enrollmentId, e.id), eq(c.manual, false)));
  const lines = schedule(e);
  if (lines.length) await tx.insert(c).values(lines.map((l) => ({ ...l, enrollmentId: e.id, instituteId: e.instituteId })));
}

/** Every enrolment with a balance, for the due list. Students who dropped are left out. */
export async function openAccounts(instituteId: number) {
  const { enrollments: e, students: s, courses: co, charges: c, receipts: r } = schema;
  const rows = await db()
    .select({ id: e.id, studentId: s.id, name: s.name, rollNo: s.rollNo, phone: s.phone, whatsapp: s.whatsapp, status: s.status, course: co.name })
    .from(e)
    .innerJoin(s, eq(s.id, e.studentId))
    .innerJoin(co, eq(co.id, e.courseId))
    .where(and(eq(e.instituteId, instituteId), ne(s.status, "dropped")));
  if (!rows.length) return [];
  const ids = rows.map((x) => x.id);
  const [lines, paid] = await Promise.all([
    db().select().from(c).where(inArray(c.enrollmentId, ids)),
    db()
      .select({ id: r.enrollmentId, n: sql<string>`sum(${r.amount})` })
      .from(r)
      .where(and(inArray(r.enrollmentId, ids), isNull(r.cancelledAt)))
      .groupBy(r.enrollmentId),
  ]);
  const paidMap = new Map(paid.map((p) => [p.id, Number(p.n)]));
  const now = today();
  return rows
    .map((x) => ({ ...x, account: ledger(lines.filter((l) => l.enrollmentId === x.id), paidMap.get(x.id) ?? 0, now) }))
    .filter((x) => x.account.balance > 0);
}
