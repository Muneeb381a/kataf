import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { addBatch, setBatchStatus } from "./actions";

const statuses: [string, string][] = [["upcoming", "Upcoming"], ["running", "Running"], ["finished", "Finished"]];

export default async function Batches() {
  const user = await requireUser();
  const { batches: b, courses: c, enrollments: e, students: s } = schema;
  const [rows, courses, filled] = await Promise.all([
    db().select({ b, course: c.name }).from(b).innerJoin(c, eq(c.id, b.courseId)).where(eq(b.instituteId, user.instituteId)).orderBy(desc(b.id)),
    db().select().from(c).where(and(eq(c.instituteId, user.instituteId), eq(c.active, true))).orderBy(asc(c.id)),
    db()
      .select({ batchId: e.batchId, n: count() })
      .from(e)
      .innerJoin(s, eq(s.id, e.studentId))
      .where(and(eq(e.instituteId, user.instituteId), ne(s.status, "dropped")))
      .groupBy(e.batchId),
  ]);
  const taken = new Map(filled.map((f) => [f.batchId, f.n]));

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
            <Input label="Teacher" name="teacher" />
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
          <ActionForm action={setBatchStatus} submit="Save" className={grid}>
            <input type="hidden" name="id" value={x.id} />
            <Select label="Status" name="status" defaultValue={x.status} options={statuses} />
          </ActionForm>
        </Card>
      ))}
    </>
  );
}
