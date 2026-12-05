import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { StudentsView } from "@/components/admin/StudentsView";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { rupees } from "@/lib/admin/util";

const LIMIT = 100;
const statuses = ["active", "completed", "frozen", "dropped"] as const;

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await requireUser();
  const asked = await searchParams;
  const q = asked.q?.trim().slice(0, 80) ?? "";
  const status = statuses.find((v) => v === asked.status);
  const { students: s, enrollments: e, courses: c } = schema;
  const mine = eq(s.instituteId, user.instituteId);
  const term = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const match = q ? or(...[s.name, s.fatherName, s.rollNo, s.phone, s.cnic].map((col) => ilike(col, term))) : undefined;

  const [rows, totals] = await Promise.all([
    db().select().from(s).where(and(mine, match, status ? eq(s.status, status) : undefined)).orderBy(desc(s.id)).limit(LIMIT),
    db().select({ status: s.status, n: count() }).from(s).where(mine).groupBy(s.status),
  ]);
  const joined = rows.length
    ? await db()
        .select({ studentId: e.studentId, name: c.name })
        .from(e)
        .innerJoin(c, eq(c.id, e.courseId))
        .where(inArray(e.studentId, rows.map((r) => r.id)))
    : [];
  const accounts = await openAccounts(user.instituteId);

  return (
    <StudentsView
      q={q}
      status={status ?? ""}
      limit={LIMIT}
      counts={Object.fromEntries(totals.map((t) => [t.status, t.n]))}
      rows={rows.map((r) => {
        const overdue = accounts.filter((x) => x.studentId === r.id).reduce((n, x) => n + x.account.overdue, 0);
        return {
          id: r.id,
          rollNo: r.rollNo,
          name: r.name,
          father: r.fatherName,
          phone: r.phone,
          wa: (r.whatsapp || r.phone).replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92"),
          courses: joined.filter((j) => j.studentId === r.id).map((j) => j.name),
          status: r.status,
          overdue: overdue ? rupees(overdue) : null,
        };
      })}
    />
  );
}
