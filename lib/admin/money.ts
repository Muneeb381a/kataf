import { and, asc, between, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "./db";
import { SALARY, monthRange } from "./report";

/** Money in and out for each of the given months, counted on the day it moved. */
export async function cashflow(instituteId: number, months: string[]) {
  const { receipts: r, expenses: x } = schema;
  const from = monthRange(months[months.length - 1]).from;
  const to = monthRange(months[0]).to;
  const rm = sql<string>`to_char(${r.paidOn}, 'YYYY-MM')`;
  const xm = sql<string>`to_char(${x.spentOn}, 'YYYY-MM')`;
  const [income, spent] = await Promise.all([
    db()
      .select({ month: rm, n: sql<string>`sum(${r.amount})` })
      .from(r)
      .where(and(eq(r.instituteId, instituteId), isNull(r.cancelledAt), between(r.paidOn, from, to)))
      .groupBy(sql`1`),
    db()
      .select({ month: xm, category: x.category, n: sql<string>`sum(${x.amount})` })
      .from(x)
      .where(and(eq(x.instituteId, instituteId), isNull(x.cancelledAt), between(x.spentOn, from, to)))
      .groupBy(sql`1`, x.category),
  ]);
  return months.map((month) => {
    const out = spent.filter((s) => s.month === month).map((s) => ({ category: s.category, n: Number(s.n) }));
    const received = Number(income.find((i) => i.month === month)?.n ?? 0);
    const salaries = out.filter((s) => s.category === SALARY).reduce((n, s) => n + s.n, 0);
    const other = out.filter((s) => s.category !== SALARY).reduce((n, s) => n + s.n, 0);
    return { month, received, salaries, other, net: received - salaries - other, byCategory: out.sort((a, b) => b.n - a.n) };
  });
}

export function expensesBetween(instituteId: number, from: string, to: string) {
  const { expenses: x, users: u } = schema;
  return db()
    .select({ x, by: u.name })
    .from(x)
    .innerJoin(u, eq(u.id, x.createdBy))
    .where(and(eq(x.instituteId, instituteId), between(x.spentOn, from, to)))
    .orderBy(asc(x.spentOn), asc(x.id));
}
