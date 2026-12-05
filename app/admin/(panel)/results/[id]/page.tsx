import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Table, Title, grid, primaryLink } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { recordFor } from "@/lib/admin/own";
import { today } from "@/lib/admin/util";
import { addInternshipNote, endInternship, issueCertificate, revokeCertificate, startInternship } from "../actions";

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const r = await recordFor(user.instituteId, (await params).id);
  const admin = user.role === "admin";
  const { certificate: k, internship: n } = r;

  return (
    <>
      <Title action={<Link href={`/admin/results/${r.e.id}/print`} className={primaryLink}>Print result card</Link>}>{r.student.name}</Title>
      <p className="-mt-3 mb-4 text-[15px] text-muted">
        <Link href={`/admin/students/${r.student.id}`} className="link-quiet">{r.student.rollNo}</Link> · {r.course.name}
      </p>

      <Card title={r.marks.percent === null ? "Results: no assignments yet" : `Results: ${r.marks.got} of ${r.marks.total} (${r.marks.percent}%)`}>
        <Table
          empty="No assignments yet."
          head={["Assignment", "Due", "Marks"]}
          rows={r.work.map((w) => [
            `${w.title}${w.isFinal ? " (final project)" : ""}`,
            w.dueOn,
            w.status === "checked" ? `${w.marks}/${w.totalMarks}` : w.status === "submitted" ? "waiting for marks" : w.status === "resubmit" ? "doing again" : "not sent",
          ])}
        />
      </Card>

      <Card title="Certificate">
        <ul className="mb-4 text-[15px]">
          {r.checks.map((c) => (
            <li key={c.text} className={c.ok ? "text-olive" : "text-brand-red"}>{c.ok ? "✓" : "✗"} {c.text}</li>
          ))}
        </ul>
        {r.revoked.map((x) => (
          <p key={x.id} className="mb-2 text-[14px] text-muted">Revoked {x.code}: {x.revokedReason ?? "no reason recorded"}</p>
        ))}
        {k ? (
          <>
            <p className="mb-3 text-[15px]">
              <b>{k.code}</b> · issued {k.issuedOn} · {k.studentName}
              {k.overrideReason && <span className="block text-muted">Issued by admin although a rule was not met: {k.overrideReason}</span>}
            </p>
            <p className="mb-3 flex flex-wrap gap-4">
              <Link href={`/admin/certificates/${k.id}/print`} className={primaryLink}>Print certificate</Link>
              <Link href={`/verify/${k.code}`} className="link-quiet self-center text-olive">Open verify page</Link>
            </p>
            {admin && (
              <details>
                <summary className="cursor-pointer text-[15px] text-brand-red">Revoke (to correct a mistake, revoke and issue again)</summary>
                <ActionForm action={revokeCertificate} submit="Revoke certificate" className={`mt-2 ${grid}`}>
                  <input type="hidden" name="id" value={k.id} />
                  <Input label="Reason" name="reason" required wide />
                </ActionForm>
              </details>
            )}
          </>
        ) : r.eligible || admin ? (
          <ActionForm action={issueCertificate} submit={r.eligible ? "Issue certificate" : "Issue anyway"} className={grid}>
            <input type="hidden" name="enrollmentId" value={r.e.id} />
            {!r.eligible && <Input label="Why issue it although a rule is not met?" name="overrideReason" required wide />}
            <p className="col-span-full text-[14px] text-muted">The certificate prints the name as “{r.student.name}”. Correct the spelling first if needed.</p>
          </ActionForm>
        ) : (
          <p className="text-muted">It can be issued when every line above has a tick.</p>
        )}
      </Card>

      <Card title="Internship">
        {!n ? (
          k ? (
            <ActionForm action={startInternship} submit="Start internship" className={grid}>
              <input type="hidden" name="enrollmentId" value={r.e.id} />
              <Input label="Role" name="role" required placeholder="e.g. Junior designer" />
              <Input label="Mentor" name="mentor" required />
              <Input label="Start date" name="startsOn" type="date" required defaultValue={today()} />
            </ActionForm>
          ) : (
            <p className="text-muted">Available after the certificate is issued.</p>
          )
        ) : (
          <>
            <p className="mb-3 text-[15px]">
              <b>{n.role}</b> with {n.mentor} · {n.startsOn} to {n.endsOn ?? "now"} · {n.status}
            </p>
            {r.notes.map((x) => (
              <p key={x.id} className="border-b border-line py-1 text-[15px]">
                <b>{x.kind === "task" ? "Task" : "Feedback"}</b> · {x.createdAt.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" })} · {x.text}
              </p>
            ))}
            {n.status === "running" && (
              <>
                <ActionForm action={addInternshipNote} submit="Add" resetOnOk className={`mt-3 ${grid}`}>
                  <input type="hidden" name="internshipId" value={n.id} />
                  <Select label="Type" name="kind" options={[["task", "Task"], ["feedback", "Monthly feedback"]]} />
                  <Input label="Text" name="text" required />
                </ActionForm>
                <details className="mt-4">
                  <summary className="cursor-pointer text-[15px] text-olive">End the internship</summary>
                  <ActionForm action={endInternship} submit="End internship" className={`mt-2 ${grid}`}>
                    <input type="hidden" name="internshipId" value={n.id} />
                    <Select label="Outcome" name="status" options={[["completed", "Completed"], ["stopped", "Stopped early"]]} />
                    <Input label="End date" name="endsOn" type="date" required defaultValue={today()} />
                  </ActionForm>
                </details>
              </>
            )}
            {n.status === "completed" && <Link href={`/admin/internships/${n.id}/print`} className={`mt-3 inline-block ${primaryLink}`}>Print internship letter</Link>}
          </>
        )}
      </Card>
    </>
  );
}
