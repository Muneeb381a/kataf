import { and, count, desc, eq, inArray, ne } from "drizzle-orm";
import { BatchesToday } from "@/components/admin/BatchesToday";
import { requireMember } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { today } from "@/lib/admin/util";
import { kindOnDate, type Group } from "@/lib/timetable";

export default async function MyBatches() {
  const user = await requireMember();
  const { batches: b, courses: c, classSessions: s } = schema;
  const rows = await db()
    .select({ b, course: c.name, track: c.track })
    .from(b)
    .innerJoin(c, eq(c.id, b.courseId))
    .where(and(eq(b.instituteId, user.instituteId), ne(b.status, "finished"), user.role === "teacher" ? eq(b.teacherId, user.id) : undefined))
    .orderBy(desc(b.id));
  const done = rows.length
    ? await db().select({ id: s.batchId }).from(s).where(and(eq(s.heldOn, today()), inArray(s.batchId, rows.map((r) => r.b.id))))
    : [];
  const marked = new Set(done.map((d) => d.id));
  const { enrollments: e, students: st } = schema;
  const sizes = rows.length
    ? await db()
        .select({ id: e.batchId, n: count() })
        .from(e)
        .innerJoin(st, eq(st.id, e.studentId))
        .where(and(eq(st.status, "active"), inArray(e.batchId, rows.map((r) => r.b.id))))
        .groupBy(e.batchId)
    : [];

  return (
    <BatchesToday
      title={user.role === "teacher" ? "My batches" : "Attendance"}
      rows={rows.map(({ b: x, course, track }) => ({
        id: x.id,
        name: x.name,
        course,
        days: x.days,
        kind: kindOnDate(track as Group, today()),
        time: x.time,
        room: x.room,
        students: sizes.find((n) => n.id === x.id)?.n ?? 0,
        marked: marked.has(x.id),
      }))}
    />
  );
}
