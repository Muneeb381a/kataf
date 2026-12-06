import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { LabEditor } from "@/components/admin/LabEditor";
import { Chip, PageHead, card, pill } from "@/components/admin/kit";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { levelNames, trackLook, trackNames } from "@/lib/labs";
import { tryOnly } from "../actions";

export default async function TryLab({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) notFound();
  const x = schema.labExercises;
  const [e] = await db().select().from(x).where(and(eq(x.id, id), eq(x.instituteId, user.instituteId)));
  if (!e) notFound();
  const same = await db().select({ id: x.id, title: x.title }).from(x).where(and(eq(x.instituteId, user.instituteId), eq(x.track, e.track))).orderBy(asc(x.position), asc(x.id));
  const at = same.findIndex((s) => s.id === id);
  const after = same[at + 1];
  const look = trackLook[e.track];

  return (
    <>
      <PageHead title={e.title} sub={`${trackNames[e.track]} exercise · trying it as a student sees it. Nothing is saved.`}>
        <Link href="/admin/labs" className={pill}>← All labs</Link>
      </PageHead>
      <div className={`${card} mb-4 border-l-4 p-4`} style={{ borderLeftColor: look.color }}>
        <p className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-muted">
          What to do <Chip tone={e.level === "easy" ? "green" : e.level === "medium" ? "amber" : "red"}>{levelNames[e.level]}</Chip>
        </p>
        <p className="whitespace-pre-line text-[15.5px] leading-relaxed">{e.instructions}</p>
      </div>
      <LabEditor
        key={e.id}
        exerciseId={e.id}
        track={e.track}
        starter={e.starter}
        saved={null}
        alreadyPassed={false}
        page={e.page}
        checks={e.checks}
        sql={{ setup: e.setupSql, solution: e.solutionSql, verify: e.verifySql }}
        hint={e.hint}
        next={after ? { href: `/admin/labs/${after.id}`, title: after.title } : null}
        back="/admin/labs"
        save={tryOnly}
      />
    </>
  );
}
