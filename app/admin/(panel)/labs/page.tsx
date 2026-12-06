import { and, asc, count, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { LabsAdminView } from "@/components/admin/LabsAdminView";
import { Area, Input, Select } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { labTracks } from "@/lib/db/schema";
import { checksText, levelNames, levels, trackNames } from "@/lib/labs";
import { addExercise, updateExercise } from "./actions";

function Fields({ e }: { e?: typeof schema.labExercises.$inferSelect }) {
  return (
    <>
      <Select label="Subject" name="track" defaultValue={e?.track ?? "html"} options={labTracks.map((t) => [t, trackNames[t]])} />
      <Input label="Title" name="title" required defaultValue={e?.title} />
      <Select label="Level" name="level" defaultValue={e?.level ?? "easy"} options={levels.map((l) => [l, levelNames[l]])} />
      <Input label="Order (small first)" name="position" type="number" min={0} defaultValue={e?.position ?? 0} />
      <Area label="What the student must do" name="instructions" required defaultValue={e?.instructions} />
      <Area label="Hint (shown when the student taps Hint)" name="hint" rows={2} defaultValue={e?.hint} />
      <Area label="Starting code" name="starter" mono rows={5} defaultValue={e?.starter} />
      <Area label="HTML, CSS and JavaScript: checks, one per line as  Label :: expression" name="checks" mono rows={4} defaultValue={e ? checksText(e.checks) : ""} placeholder={`Has a heading :: !!document.querySelector("h1")`} />
      <Area label="CSS and JavaScript: the page the code is added to" name="page" mono rows={4} defaultValue={e?.page} />
      <Area label="PostgreSQL: setup (create tables, insert rows)" name="setupSql" mono rows={4} defaultValue={e?.setupSql} />
      <Area label="PostgreSQL: solution query" name="solutionSql" mono rows={3} defaultValue={e?.solutionSql} />
      <Area label="PostgreSQL: query to compare afterwards (only for INSERT/UPDATE exercises)" name="verifySql" mono rows={2} defaultValue={e?.verifySql} />
    </>
  );
}

export default async function Labs() {
  const user = await requireUser("admin");
  const { labExercises: x, labProgress: p, students: s } = schema;
  const [rows, progress, [active]] = await Promise.all([
    db().select().from(x).where(eq(x.instituteId, user.instituteId)).orderBy(asc(x.track), asc(x.position), asc(x.id)),
    db()
      .select({ exerciseId: p.exerciseId, passed: p.passed, n: count() })
      .from(p)
      .innerJoin(x, eq(x.id, p.exerciseId))
      .where(eq(x.instituteId, user.instituteId))
      .groupBy(p.exerciseId, p.passed),
    db().select({ n: count() }).from(s).where(and(eq(s.instituteId, user.instituteId), eq(s.status, "active"))),
  ]);
  const n = (id: number, passed: boolean) => progress.find((r) => r.exerciseId === id && r.passed === passed)?.n ?? 0;

  return (
    <LabsAdminView
      students={active.n}
      add={
        <ActionForm action={addExercise} submit="Add exercise" resetOnOk className="grid gap-3 sm:grid-cols-2">
          <Fields />
        </ActionForm>
      }
      rows={rows.map((e) => ({
        id: e.id,
        track: trackNames[e.track],
        level: levelNames[e.level],
        title: e.title,
        active: e.active,
        solved: n(e.id, true),
        tried: n(e.id, true) + n(e.id, false),
        edit: (
          <ActionForm action={updateExercise} submit="Save" className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={e.id} />
            <Fields e={e} />
            <Select label="Shown to students" name="active" defaultValue={e.active ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No (hidden)"]]} />
          </ActionForm>
        ),
      }))}
    />
  );
}
