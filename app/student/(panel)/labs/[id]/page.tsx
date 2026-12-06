import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { LabEditor } from "@/components/admin/LabEditor";
import { Chip, PageHead, card, pill } from "@/components/admin/kit";
import { db, schema } from "@/lib/admin/db";
import { requireStudent } from "@/lib/admin/student-auth";
import { levelNames, trackLook, trackNames } from "@/lib/labs";
import { saveLab } from "../actions";

export default async function Lab({ params }: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const { labExercises: x, labProgress: p } = schema;
  const [e] = await db().select().from(x).where(and(eq(x.id, id), eq(x.instituteId, student.instituteId), eq(x.active, true)));
  if (!e) notFound();
  const [mine] = await db().select().from(p).where(and(eq(p.studentId, student.id), eq(p.exerciseId, id)));
  // The next exercise of the same subject, so a student can keep going.
  const same = await db()
    .select({ id: x.id, title: x.title })
    .from(x)
    .where(and(eq(x.instituteId, student.instituteId), eq(x.active, true), eq(x.track, e.track)))
    .orderBy(asc(x.position), asc(x.id));
  const at = same.findIndex((s) => s.id === id);
  const after = same[at + 1];
  const look = trackLook[e.track];

  return (
    <>
      <PageHead title={e.title} sub={`${trackNames[e.track]} · exercise ${at + 1} of ${same.length}`}>
        <Link href="/student/labs" className={pill}>← All labs</Link>
      </PageHead>
      <div className={`${card} mb-4 flex items-start gap-4 border-l-4 p-4`} style={{ borderLeftColor: look.color }}>
        <div className="min-w-0 flex-1">
          <p className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-muted">
            What to do <Chip tone={e.level === "easy" ? "green" : e.level === "medium" ? "amber" : "red"}>{levelNames[e.level]}</Chip>
          </p>
          <p className="whitespace-pre-line text-[15.5px] leading-relaxed">{e.instructions}</p>
        </div>
      </div>
      <LabEditor
        key={e.id}
        exerciseId={e.id}
        track={e.track}
        starter={e.starter}
        saved={mine?.code ?? null}
        alreadyPassed={mine?.passed ?? false}
        page={e.page}
        checks={e.checks}
        sql={{ setup: e.setupSql, solution: e.solutionSql, verify: e.verifySql }}
        hint={e.hint}
        next={after ? { href: `/student/labs/${after.id}`, title: after.title } : null}
        back="/student/labs"
        save={saveLab}
      />
    </>
  );
}
