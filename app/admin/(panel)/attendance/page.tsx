import { and, eq } from "drizzle-orm";
import { AbsencesView } from "@/components/admin/AbsencesView";
import { waNumber } from "@/components/admin/kit";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { summariesFor } from "@/lib/admin/register";

export default async function Absences() {
  const user = await requireUser();
  const { enrollments: e, students: s, courses: c, batches: b, institutes: i } = schema;
  const [[institute], rows] = await Promise.all([
    db().select().from(i).where(eq(i.id, user.instituteId)),
    db()
      .select({ id: e.id, studentId: s.id, name: s.name, rollNo: s.rollNo, phone: s.phone, whatsapp: s.whatsapp, course: c.name, batch: b.name })
      .from(e)
      .innerJoin(s, eq(s.id, e.studentId))
      .innerJoin(c, eq(c.id, e.courseId))
      .innerJoin(b, eq(b.id, e.batchId))
      .where(and(eq(e.instituteId, user.instituteId), eq(s.status, "active"), eq(b.status, "running"))),
  ]);
  const summaries = await summariesFor(rows.map((r) => r.id));
  const low = rows
    .map((r) => ({ ...r, a: summaries.get(r.id)! }))
    .filter((r) => r.a.streak >= 3 || (r.a.percent !== null && r.a.percent < institute.minAttendance))
    .sort((x, y) => y.a.streak - x.a.streak || (x.a.percent ?? 100) - (y.a.percent ?? 100));

  return (
    <AbsencesView
      min={institute.minAttendance}
      watched={rows.length}
      rows={low.map((r) => {
        const text = `Assalam o alaikum. Al-Kausar Computer Institute: ${r.name} (${r.rollNo}) ki ${r.course} mein hazri ${r.a.percent ?? 0}% hai. Certificate ke liye ${institute.minAttendance}% zaroori hai. Baraye meharbani class mein hazri yaqeeni banayein.`;
        return {
          id: r.id,
          studentId: r.studentId,
          name: r.name,
          rollNo: r.rollNo,
          batch: r.batch,
          percent: r.a.percent ?? 0,
          streak: r.a.streak,
          wa: `https://wa.me/${waNumber(r.whatsapp || r.phone)}?text=${encodeURIComponent(text)}`,
        };
      })}
    />
  );
}
