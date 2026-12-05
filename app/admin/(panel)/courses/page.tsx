import { and, asc, count, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { CoursesView } from "@/components/admin/CoursesView";
import { Input, Select } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { modulesOf } from "@/lib/admin/register";
import { rupees } from "@/lib/admin/util";
import { courses as published } from "@/lib/courses";
import { updateCourse } from "./actions";

export default async function Courses() {
  const user = await requireUser();
  const { courses: c, enrollments: e, students: s, batches: b } = schema;
  const [rows, students, batches] = await Promise.all([
    db().select().from(c).where(eq(c.instituteId, user.instituteId)).orderBy(asc(c.id)),
    db()
      .select({ id: e.courseId, n: count() })
      .from(e)
      .innerJoin(s, eq(s.id, e.studentId))
      .where(and(eq(e.instituteId, user.instituteId), eq(s.status, "active")))
      .groupBy(e.courseId),
    db().select({ id: b.courseId, n: count() }).from(b).where(and(eq(b.instituteId, user.instituteId), eq(b.status, "running"))).groupBy(b.courseId),
  ]);

  return (
    <CoursesView
      courses={rows.map((x) => ({
        id: x.id,
        name: x.name,
        about: published.find((p) => p.slug === x.slug)?.short ?? "",
        track: x.track,
        weeks: x.weeks,
        fee: x.defaultFee ? rupees(x.defaultFee) : null,
        open: x.active,
        students: students.find((n) => n.id === x.id)?.n ?? 0,
        batches: batches.find((n) => n.id === x.id)?.n ?? 0,
        modules: modulesOf(x.slug),
        edit:
          user.role === "admin" ? (
            <ActionForm action={updateCourse} submit="Save" className="grid gap-3">
              <input type="hidden" name="id" value={x.id} />
              <Input label="Default fee (Rs.)" name="defaultFee" type="number" min={0} defaultValue={x.defaultFee ?? ""} />
              <Select label="Open for admission" name="active" defaultValue={x.active ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No"]]} />
            </ActionForm>
          ) : undefined,
      }))}
    />
  );
}
