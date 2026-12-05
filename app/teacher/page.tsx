import Link from "next/link";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { Card, Title } from "@/components/admin/ui";
import { requireMember } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { today } from "@/lib/admin/util";

export default async function MyBatches() {
  const user = await requireMember();
  const { batches: b, courses: c, classSessions: s } = schema;
  const rows = await db()
    .select({ b, course: c.name })
    .from(b)
    .innerJoin(c, eq(c.id, b.courseId))
    .where(and(eq(b.instituteId, user.instituteId), ne(b.status, "finished"), user.role === "teacher" ? eq(b.teacherId, user.id) : undefined))
    .orderBy(desc(b.id));
  const done = rows.length
    ? await db().select({ id: s.batchId }).from(s).where(and(eq(s.heldOn, today()), inArray(s.batchId, rows.map((r) => r.b.id))))
    : [];
  const marked = new Set(done.map((d) => d.id));

  return (
    <>
      <Title>{user.role === "teacher" ? "My batches" : "Batches"}</Title>
      {!rows.length && <p className="text-muted">No batches yet. The office assigns them under Batches.</p>}
      {rows.map(({ b: x, course }) => (
        <Link key={x.id} href={`/teacher/batches/${x.id}`} className="block">
          <Card title={x.name}>
            <p className="text-[15px]">{course} · {x.days} · {x.time}{x.room ? ` · ${x.room}` : ""}</p>
            <p className={`text-[14px] ${marked.has(x.id) ? "text-olive" : "text-muted"}`}>
              {marked.has(x.id) ? "Today's attendance is saved" : "No attendance saved today"}
            </p>
          </Card>
        </Link>
      ))}
    </>
  );
}
