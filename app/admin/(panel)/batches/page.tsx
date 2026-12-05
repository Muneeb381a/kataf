import Link from "next/link";
import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { addBatch, updateBatch } from "./actions";

const statuses: [string, string][] = [["upcoming", "Upcoming"], ["running", "Running"], ["finished", "Finished"]];

export default async function Batches() {
  const user = await requireUser();
  const { batches: b, courses: c, enrollments: e, students: s, users: u } = schema;
  const [rows, courses, filled, teachers] = await Promise.all([
    db().select({ b, course: c.name }).from(b).innerJoin(c, eq(c.id, b.courseId)).where(eq(b.instituteId, user.instituteId)).orderBy(desc(b.id)),
    db().select().from(c).where(and(eq(c.instituteId, user.instituteId), eq(c.active, true))).orderBy(asc(c.id)),
    db()
      .select({ batchId: e.batchId, n: count() })
      .from(e)
      .innerJoin(s, eq(s.id, e.studentId))
      .where(and(eq(e.instituteId, user.instituteId), ne(s.status, "dropped")))
      .groupBy(e.batchId),
    db().select({ id: u.id, name: u.name }).from(u).where(and(eq(u.instituteId, user.instituteId), eq(u.role, "teacher"), eq(u.active, true))),
  ]);
  const taken = new Map(filled.map((f) => [f.batchId, f.n]));
  const logins: [string | number, string][] = [["", "No login"], ...teachers.map((t): [number, string] => [t.id, t.name])];

  return (
    <>
      <Title>Batches</Title>
      <Card>
        <details open={!rows.length}>
          <summary className="cursor-pointer font-medium text-olive">+ New batch</summary>
          <ActionForm action={addBatch} submit="Add batch" resetOnOk className={`mt-3 ${grid}`}>
            <Select label="Course" name="courseId" required options={[["", "Choose"], ...courses.map((x): [number, string] => [x.id, x.name])]} />
            <Input label="Batch name" name="name" required placeholder="e.g. GD Morning Jan" />
            <Select label="For" name="gender" options={[["men", "Men"], ["women", "Women"]]} />
            <Input label="Days" name="days" required placeholder="Mon, Wed, Fri" />
            <Input label="Time" name="time" required placeholder="9:00 am – 11:00 am" />
            <Input label="Teacher name" name="teacher" />
            <Select label="Teacher login" name="teacherId" options={logins} />
            <Input label="Lab / room" name="room" />
            <Input label="Seats" name="seats" type="number" min={1} defaultValue={20} required />
            <Input label="Start date" name="startsOn" type="date" />
            <Select label="Status" name="status" options={statuses} />
          </ActionForm>
        </details>
      </Card>

      {rows.map(({ b: x, course }) => (
        <Card key={x.id} title={x.name}>
          <p className="text-[15px]">{course} · {x.gender === "men" ? "Men" : "Women"} · {x.days} · {x.time}</p>
          <p className="mb-3 text-[14px] text-muted">
            {[`${taken.get(x.id) ?? 0} of ${x.seats} seats filled`, x.teacher, x.room, x.startsOn && `starts ${x.startsOn}`].filter(Boolean).join(" · ")}
          </p>
          <p className="mb-2">
            <Link href={`/teacher/batches/${x.id}`} className="link-quiet font-medium text-olive">Attendance and syllabus</Link>
          </p>
          <details>
            <summary className="cursor-pointer text-[15px] text-olive">Edit batch</summary>
            <ActionForm action={updateBatch} submit="Save" className={`mt-3 ${grid}`}>
              <input type="hidden" name="id" value={x.id} />
              <Input label="Batch name" name="name" required defaultValue={x.name} />
              <Input label="Days" name="days" required defaultValue={x.days} />
              <Input label="Time" name="time" required defaultValue={x.time} />
              <Input label="Teacher name" name="teacher" defaultValue={x.teacher ?? ""} />
              <Select label="Teacher login" name="teacherId" defaultValue={x.teacherId ?? ""} options={logins} />
              <Input label="Lab / room" name="room" defaultValue={x.room ?? ""} />
              <Input label="Seats" name="seats" type="number" min={1} required defaultValue={x.seats} />
              <Input label="Start date" name="startsOn" type="date" defaultValue={x.startsOn ?? ""} />
              <Select label="Status" name="status" defaultValue={x.status} options={statuses} />
            </ActionForm>
          </details>
        </Card>
      ))}
    </>
  );
}
