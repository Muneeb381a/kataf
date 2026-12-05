import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { Card, Table, Title } from "@/components/admin/ui";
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
    <>
      <Title>Absences</Title>
      <p className="mb-4 text-[15px] text-muted">
        Active students in running batches who are below {institute.minAttendance}% attendance or have missed 3 classes in a row.
      </p>
      <Card>
        <Table
          empty="Nobody to follow up."
          head={["Student", "Batch", "Attendance", "Missed in a row", "Message"]}
          rows={low.map((r) => {
            const text = `Assalam o alaikum. Al-Kausar Computer Institute: ${r.name} (${r.rollNo}) ki ${r.course} mein hazri ${r.a.percent ?? 0}% hai. Certificate ke liye ${institute.minAttendance}% zaroori hai. Baraye meharbani class mein hazri yaqeeni banayein.`;
            const number = (r.whatsapp || r.phone).replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92");
            return [
              <Link key="s" href={`/admin/students/${r.studentId}`} className="link-quiet font-medium">{r.name}<small className="block text-muted">{r.rollNo}</small></Link>,
              r.batch,
              <b key="p" className="text-brand-red">{r.a.percent ?? 0}%</b>,
              r.a.streak,
              <a key="w" href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="link-quiet text-olive">WhatsApp</a>,
            ];
          })}
        />
      </Card>
    </>
  );
}
