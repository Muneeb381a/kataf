import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Letterhead } from "@/components/admin/Letterhead";
import { PrintBar } from "@/components/admin/PrintSheet";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { asId } from "@/lib/admin/own";
import { letterCss } from "@/lib/admin/print-css";
import { today } from "@/lib/admin/util";

export default async function PrintInternship({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { internships: n, enrollments: e, students: s, courses: c } = schema;
  const [row] = await db()
    .select({ n, student: s, course: c.name })
    .from(n)
    .innerJoin(e, eq(e.id, n.enrollmentId))
    .innerJoin(s, eq(s.id, e.studentId))
    .innerJoin(c, eq(c.id, e.courseId))
    .where(and(eq(n.id, asId((await params).id)), eq(n.instituteId, user.instituteId)));
  if (!row || row.n.status !== "completed") notFound();

  return (
    <>
      <style>{letterCss}</style>
      <PrintBar />
      <main className="sheet">
        <Letterhead />
        <p>Date: {today()}</p>
        <h1>Internship Letter</h1>
        <p>To whom it may concern,</p>
        <p>
          This is to confirm that <b>{row.student.name}</b>, son / daughter of {row.student.fatherName}, roll no. {row.student.rollNo}, completed an
          internship as <b>{row.n.role}</b> at Al-Kausar Computer Institute from <b>{row.n.startsOn}</b> to <b>{row.n.endsOn}</b>, after
          completing our {row.course} course.
        </p>
        <p>The internship was supervised by {row.n.mentor}. We wish the intern success.</p>
        <div className="signs"><p>Mentor</p><p>Director and stamp</p></div>
      </main>
    </>
  );
}
