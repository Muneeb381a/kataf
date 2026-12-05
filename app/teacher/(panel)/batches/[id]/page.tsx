import Link from "next/link";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { AssignmentFields } from "@/components/admin/AssignmentFields";
import { Card, Input, Select, Table, Title, inputCls } from "@/components/admin/ui";
import { marks } from "@/lib/admin/attendance";
import { requireMember } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { batchFor, modulesOf, rosterOf, summariesFor } from "@/lib/admin/register";
import { today } from "@/lib/admin/util";
import { earliestFor } from "@/lib/admin/window";
import { removeClass, saveClass, saveModule } from "./actions";
import { addAssignment } from "./assignments/actions";

export default async function BatchRegister({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string }> }) {
  const user = await requireMember();
  const { batch, course, slug } = await batchFor(user, (await params).id);
  const teacher = user.role === "teacher";
  const now = today();
  const asked = (await searchParams).date ?? "";
  const real = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked)) && new Date(asked).toISOString().startsWith(asked);
  const date = real && asked <= now ? asked : now;
  const locked = teacher && (date < earliestFor(now) || batch.status === "finished");

  const { classSessions: c, attendance: a, batchModules: m } = schema;
  const [[session], roster, history, progress] = await Promise.all([
    db().select().from(c).where(and(eq(c.batchId, batch.id), eq(c.heldOn, date))),
    rosterOf(batch.id),
    db()
      .select({ id: c.id, heldOn: c.heldOn, topic: c.topic, total: count(a.id), absent: sql<string>`count(*) filter (where ${a.status} = 'absent')` })
      .from(c)
      .leftJoin(a, eq(a.sessionId, c.id))
      .where(eq(c.batchId, batch.id))
      .groupBy(c.id)
      .orderBy(desc(c.heldOn))
      .limit(30),
    db().select().from(m).where(eq(m.batchId, batch.id)),
  ]);
  const saved = session ? await db().select().from(a).where(eq(a.sessionId, session.id)) : [];
  const savedMark = new Map(saved.map((x) => [x.enrollmentId, x.status]));
  // Active students admitted by that day, plus anyone already marked in that class.
  const list = roster.filter((s) => savedMark.has(s.enrollmentId) || (s.status === "active" && s.admittedOn <= date));
  const summaries = await summariesFor(list.map((s) => s.enrollmentId));
  const { assignments: g, submissions: w } = schema;
  const given = await db()
    .select({ id: g.id, title: g.title, dueOn: g.dueOn, waiting: sql<string>`count(*) filter (where ${w.status} = 'submitted')` })
    .from(g)
    .leftJoin(w, eq(w.assignmentId, g.id))
    .where(eq(g.batchId, batch.id))
    .groupBy(g.id)
    .orderBy(desc(g.dueOn), desc(g.id));
  const modules = modulesOf(slug);
  const byName = new Map(progress.map((p) => [p.name, p]));
  const finished = modules.filter((name) => byName.get(name)?.doneOn).length;

  return (
    <>
      <Title>{batch.name}</Title>
      <p className="-mt-3 mb-4 text-[15px] text-muted">{course} · {batch.days} · {batch.time}</p>

      <form className="mb-4 flex gap-2">
        <input className={inputCls} type="date" name="date" defaultValue={date} max={now} aria-label="Class date" />
        <button className="rounded border border-olive px-4 text-olive">Open</button>
      </form>

      <Card title={`Attendance · ${date}${session ? " (saved)" : ""}`}>
        {locked ? (
          <p className="text-muted">This class can only be changed by the office.</p>
        ) : !list.length ? (
          <p className="text-muted">No active students in this batch on this date.</p>
        ) : (
          // key: switching the date must reset the ticks and the topic
          <ActionForm key={date} action={saveClass} submit="Save attendance" className="grid gap-2">
            <input type="hidden" name="batchId" value={batch.id} />
            <input type="hidden" name="heldOn" value={date} />
            {list.map((s) => {
              const sum = summaries.get(s.enrollmentId);
              return (
                <fieldset key={s.enrollmentId} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
                  <legend className="sr-only">{s.name}</legend>
                  <span className="text-[15px]">
                    <b>{s.name}</b>
                    <small className="block text-muted">{s.rollNo}{sum?.percent != null && ` · ${sum.percent}%`}</small>
                  </span>
                  <span className="flex gap-1">
                    {marks.map(([value, text]) => (
                      <label key={value} className="cursor-pointer">
                        <input type="radio" name={`s_${s.enrollmentId}`} value={value} defaultChecked={(savedMark.get(s.enrollmentId) ?? "present") === value} className="peer sr-only" />
                        <span className="block min-w-11 rounded border border-line px-2 py-2 text-center text-[14px] peer-checked:border-olive peer-checked:bg-olive peer-checked:text-paper peer-focus-visible:outline-2">
                          {text}
                        </span>
                      </label>
                    ))}
                  </span>
                </fieldset>
              );
            })}
            <Input label="Topic taught and lab work" name="topic" defaultValue={session?.topic ?? ""} wide />
          </ActionForm>
        )}
        {session && !teacher && (
          <details className="mt-3">
            <summary className="cursor-pointer text-[14px] text-brand-red">Entered on the wrong date?</summary>
            <ActionForm action={removeClass} submit="Remove this class" className="mt-2">
              <input type="hidden" name="batchId" value={batch.id} />
              <input type="hidden" name="sessionId" value={session.id} />
            </ActionForm>
          </details>
        )}
      </Card>

      <Card title="Assignments">
        <Table
          empty="No assignments yet."
          head={["Assignment", "Due", "To check"]}
          rows={given.map((x) => [
            <Link key="l" href={`/teacher/batches/${batch.id}/assignments/${x.id}`} className="link-quiet font-medium">{x.title}</Link>,
            x.dueOn,
            Number(x.waiting) || "—",
          ])}
        />
        <details className="mt-3">
          <summary className="cursor-pointer font-medium text-olive">+ New assignment</summary>
          <ActionForm action={addAssignment} submit="Give assignment" resetOnOk className="mt-3 grid gap-3">
            <input type="hidden" name="batchId" value={batch.id} />
            <AssignmentFields />
          </ActionForm>
        </details>
      </Card>

      <Card title={`Syllabus · ${finished} of ${modules.length} modules done`}>
        {modules.map((name, i) => {
          const p = byName.get(name);
          const state = p?.doneOn ? "done" : p?.startedOn ? "doing" : "todo";
          return (
            <details key={name} className="border-b border-line py-2">
              <summary className="cursor-pointer text-[15px]">
                {i + 1}. {name}
                <small className={`ml-2 ${state === "todo" ? "text-muted" : "text-olive"}`}>
                  {state === "done" ? `done ${p!.doneOn}` : state === "doing" ? `started ${p!.startedOn}` : "not started"}
                </small>
              </summary>
              {p?.link && (
                <p className="mt-1 text-[14px]"><a href={p.link} target="_blank" rel="noreferrer" className="link-quiet text-olive">Open notes</a></p>
              )}
              <ActionForm action={saveModule} submit="Save" className="mt-2 grid gap-2">
                <input type="hidden" name="batchId" value={batch.id} />
                <input type="hidden" name="name" value={name} />
                <Select label="Progress" name="state" defaultValue={state} options={[["todo", "Not started"], ["doing", "In progress"], ["done", "Done"]]} />
                <Input label="Notes or video link" name="link" type="url" defaultValue={p?.link ?? ""} />
              </ActionForm>
            </details>
          );
        })}
      </Card>

      <Card title="Recent classes">
        <Table
          empty="No classes saved yet."
          head={["Date", "Topic", "Absent"]}
          rows={history.map((h) => [
            <Link key="l" href={`/teacher/batches/${batch.id}?date=${h.heldOn}`} className="link-quiet">{h.heldOn}</Link>,
            h.topic ?? "—",
            `${Number(h.absent)} of ${h.total}`,
          ])}
        />
      </Card>
    </>
  );
}
