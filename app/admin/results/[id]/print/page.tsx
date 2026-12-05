import { Letterhead } from "@/components/admin/Letterhead";
import { PrintBar } from "@/components/admin/PrintSheet";
import { requireUser } from "@/lib/admin/auth";
import { recordFor } from "@/lib/admin/own";
import { letterCss } from "@/lib/admin/print-css";
import { today } from "@/lib/admin/util";

export default async function PrintResult({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const r = await recordFor(user.instituteId, (await params).id);
  return (
    <>
      <style>{letterCss}</style>
      <PrintBar />
      <main className="sheet">
        <Letterhead />
        <h1>Result Card</h1>
        <p>
          <b>{r.student.name}</b> · son / daughter of {r.student.fatherName}<br />
          Roll no. {r.student.rollNo} · Course: {r.course.name} · Date: {today()}
        </p>
        <table>
          <thead><tr><th>Assignment</th><th>Total</th><th>Obtained</th></tr></thead>
          <tbody>
            {r.work.map((w, i) => (
              <tr key={i}>
                <td>{w.title}{w.isFinal ? " (final project)" : ""}</td>
                <td>{w.totalMarks}</td>
                <td>{w.status === "checked" ? w.marks : "—"}</td>
              </tr>
            ))}
            <tr><th>Total</th><th>{r.marks.total}</th><th>{r.marks.got}</th></tr>
          </tbody>
        </table>
        <p>
          Percentage: <b>{r.marks.percent === null ? "—" : `${r.marks.percent}%`}</b> (passing {r.institute.passingMarks}%) · Result:{" "}
          <b>{r.marks.waiting ? "In progress" : r.marks.passed && r.marks.finalPassed ? "Pass" : "Not passed"}</b><br />
          Attendance: <b>{r.attendance.percent === null ? "—" : `${r.attendance.percent}%`}</b>
        </p>
        <div className="signs"><p>Instructor</p><p>Director and stamp</p></div>
      </main>
    </>
  );
}
