import { and, asc, eq, ne } from "drizzle-orm";
import { db, schema } from "./db";

/** Active courses and open batches for the admission forms. */
export async function enrolOptions(instituteId: number) {
  const { courses, batches } = schema;
  const [c, b] = await Promise.all([
    db()
      .select({ id: courses.id, name: courses.name, defaultFee: courses.defaultFee, track: courses.track, weeks: courses.weeks })
      .from(courses)
      .where(and(eq(courses.instituteId, instituteId), eq(courses.active, true)))
      .orderBy(asc(courses.id)),
    db().select().from(batches).where(and(eq(batches.instituteId, instituteId), ne(batches.status, "finished"))),
  ]);
  return {
    courses: c,
    batches: b.map((x) => ({
      id: x.id,
      courseId: x.courseId,
      gender: x.gender,
      name: x.name,
      when: `${x.time} · ${x.days}`,
      label: `${x.name} · ${x.gender === "men" ? "Men" : "Women"} · ${x.time} · ${x.days}`,
    })),
  };
}

export type EnrolOptions = Awaited<ReturnType<typeof enrolOptions>>;
