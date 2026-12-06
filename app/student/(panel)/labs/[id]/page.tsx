import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { LabEditor } from "@/components/admin/LabEditor";
import { PageHead, card, pill } from "@/components/admin/kit";
import { db, schema } from "@/lib/admin/db";
import { requireStudent } from "@/lib/admin/student-auth";
import { trackNames } from "@/lib/labs";
import { saveLab } from "../actions";

export default async function Lab({ params }: { params: Promise<{ id: string }> }) {
  const student = await requireStudent();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const { labExercises: x, labProgress: p } = schema;
  const [e] = await db().select().from(x).where(and(eq(x.id, id), eq(x.instituteId, student.instituteId), eq(x.active, true)));
  if (!e) notFound();
  const [mine] = await db().select().from(p).where(and(eq(p.studentId, student.id), eq(p.exerciseId, id)));

  return (
    <>
      <PageHead title={e.title} sub={`${trackNames[e.track]} exercise`}>
        <Link href="/student/labs" className={pill}>← All labs</Link>
      </PageHead>
      <div className={`${card} mb-4 p-4`}>
        <p className="mb-1 text-[13px] font-semibold text-muted">What to do</p>
        <p className="whitespace-pre-line text-[15px]">{e.instructions}</p>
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
        save={saveLab}
      />
    </>
  );
}
