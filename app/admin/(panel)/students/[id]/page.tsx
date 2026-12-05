import { notFound } from "next/navigation";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { EnrolFields } from "@/components/admin/EnrolFields";
import { EnrolmentCard } from "@/components/admin/EnrolmentCard";
import { StudentFields } from "@/components/admin/StudentFields";
import { StudentHeader } from "@/components/admin/StudentHeader";
import { Card, Select, grid } from "@/components/admin/ui";
import { accountOf } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { enrolOptions } from "@/lib/admin/options";
import { summariesFor } from "@/lib/admin/register";
import { today } from "@/lib/admin/util";
import { addEnrolment, givePortalAccess, updateStudent } from "../actions";

export default async function Student({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const studentId = Number((await params).id);
  if (!Number.isInteger(studentId) || studentId < 1 || studentId > 2_147_483_647) notFound();
  const { students: s, enrollments: e, courses: c, batches: b, users: u, receipts: r } = schema;
  const [student] = await db().select().from(s).where(and(eq(s.id, studentId), eq(s.instituteId, user.instituteId)));
  if (!student) notFound();
  const [account] = await db().select().from(schema.studentAccounts).where(eq(schema.studentAccounts.studentId, studentId));
  const [taken, options] = await Promise.all([
    db()
      .select({ e, course: c.name, batch: b.name, by: u.name })
      .from(e)
      .innerJoin(c, eq(c.id, e.courseId))
      .leftJoin(b, eq(b.id, e.batchId))
      .leftJoin(u, eq(u.id, e.feeSetBy))
      .where(eq(e.studentId, studentId))
      .orderBy(asc(e.id)),
    enrolOptions(user.instituteId),
  ]);
  const [accounts, paidSlips, presence] = await Promise.all([
    Promise.all(taken.map((t) => accountOf(db(), t.e.id))),
    taken.length ? db().select().from(r).where(inArray(r.enrollmentId, taken.map((t) => t.e.id))).orderBy(desc(r.id)) : Promise.resolve([]),
    summariesFor(taken.map((t) => t.e.id)),
  ]);

  return (
    <>
      <StudentHeader s={student} />

      {taken.map((t, i) => (
        <EnrolmentCard
          key={t.e.id}
          e={t.e}
          course={t.course}
          setBy={t.by}
          batchName={t.batch}
          account={accounts[i]}
          attendance={presence.get(t.e.id)!}
          receipts={paidSlips.filter((x) => x.enrollmentId === t.e.id)}
          batches={options.batches.filter((x) => x.courseId === t.e.courseId)}
          isAdmin={user.role === "admin"}
          today={today()}
        />
      ))}

      <Card>
        <details open={!taken.length}>
          <summary className="cursor-pointer font-medium text-olive">+ Add another course</summary>
          <ActionForm action={addEnrolment} submit="Add course" className={`mt-3 ${grid}`}>
            <input type="hidden" name="studentId" value={student.id} />
            <EnrolFields {...options} date={today()} />
          </ActionForm>
        </details>
      </Card>

      <Card title="Student portal">
        <p className="mb-3 text-[15px]">
          {!student.email
            ? "Add an email under Details to give portal access."
            : !account?.active
              ? `No access yet. Login will be ${student.email}.`
              : `Access is on for ${student.email}${account.mustChange ? " (temporary password not changed yet)" : ""}.`}
        </p>
        <div className="grid gap-3">
          <ActionForm action={givePortalAccess} submit={account?.active ? "New temporary password" : "Give portal access"}>
            <input type="hidden" name="studentId" value={student.id} />
            <input type="hidden" name="step" value="issue" />
          </ActionForm>
          {account?.active && (
            <ActionForm action={givePortalAccess} submit="Turn off access">
              <input type="hidden" name="studentId" value={student.id} />
              <input type="hidden" name="step" value="disable" />
            </ActionForm>
          )}
        </div>
      </Card>

      <span id="details" />
      <Card title="Details">
        <ActionForm action={updateStudent} submit="Save changes" className={grid}>
          <input type="hidden" name="id" value={student.id} />
          <StudentFields v={student} />
          <Select label="Status" name="status" defaultValue={student.status} options={[["active", "Active"], ["frozen", "Frozen"], ["completed", "Completed"], ["dropped", "Dropped"]]} />
        </ActionForm>
      </Card>
    </>
  );
}
