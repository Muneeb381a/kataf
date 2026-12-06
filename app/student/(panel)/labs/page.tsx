import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { Bar, Chip, Empty, PageHead, card } from "@/components/admin/kit";
import { db, schema } from "@/lib/admin/db";
import { requireStudent } from "@/lib/admin/student-auth";
import { labTracks } from "@/lib/db/schema";
import { trackNames } from "@/lib/labs";

export default async function Labs() {
  const student = await requireStudent();
  const { labExercises: x, labProgress: p } = schema;
  const [exercises, mine] = await Promise.all([
    db().select().from(x).where(and(eq(x.instituteId, student.instituteId), eq(x.active, true))).orderBy(asc(x.position), asc(x.id)),
    db().select({ exerciseId: p.exerciseId, passed: p.passed }).from(p).where(eq(p.studentId, student.id)),
  ]);
  const solved = new Set(mine.filter((m) => m.passed).map((m) => m.exerciseId));

  return (
    <>
      <PageHead title="Labs" sub="Practice coding right here. Write code, press Run, and the checks tell you what is right." />
      {!exercises.length && <Empty>No exercises yet. Your teacher will add them soon.</Empty>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {labTracks.map((track) => {
          const list = exercises.filter((e) => e.track === track);
          if (!list.length) return null;
          const done = list.filter((e) => solved.has(e.id)).length;
          return (
            <section key={track} className={`${card} min-w-0 p-4`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="font-serif text-[20px]">{trackNames[track]}</h2>
                <Chip tone={done === list.length ? "green" : "grey"}>{done} of {list.length} solved</Chip>
              </div>
              <Bar value={done / list.length} />
              <ul className="mt-3 divide-y divide-line">
                {list.map((e) => (
                  <li key={e.id}>
                    <Link href={`/student/labs/${e.id}`} className="flex items-center gap-3 py-2.5 text-[15px] hover:text-olive">
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${solved.has(e.id) ? "bg-olive text-white" : "border border-line text-muted"}`} aria-hidden="true">
                        {solved.has(e.id) ? "✓" : ""}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{e.title}</span>
                      <span className="sr-only">{solved.has(e.id) ? "solved" : "not solved yet"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
