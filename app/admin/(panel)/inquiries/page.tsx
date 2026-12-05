import Link from "next/link";
import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { today } from "@/lib/admin/util";
import { addInquiry, updateInquiry } from "./actions";

const statuses: [string, string][] = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["visit", "Visit"],
  ["admitted", "Admitted"],
  ["lost", "Not interested"],
];

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser();
  const { status } = await searchParams;
  const a = schema.applications;
  const filter =
    status === "due"
      ? and(lte(a.followUpOn, today()), inArray(a.status, ["new", "contacted", "visit"]))
      : statuses.some(([v]) => v === status)
        ? eq(a.status, status!)
        : undefined;
  const [rows, courses] = await Promise.all([
    db().select().from(a).where(and(eq(a.instituteId, user.instituteId), filter)).orderBy(desc(a.id)).limit(100),
    db().select().from(schema.courses).where(eq(schema.courses.instituteId, user.instituteId)).orderBy(asc(schema.courses.id)),
  ]);

  return (
    <>
      <Title>Inquiries</Title>
      <Card>
        <details>
          <summary className="cursor-pointer font-medium text-olive">+ Add walk-in, phone or WhatsApp inquiry</summary>
          <ActionForm action={addInquiry} submit="Add inquiry" resetOnOk className={`mt-3 ${grid}`}>
            <Input label="Name" name="name" required />
            <Input label="Phone" name="phone" required />
            <Select label="Course" name="course" options={[...courses.map((c): [string, string] => [c.name, c.name]), ["Not sure", "Not sure"]]} />
            <Select label="Source" name="sourcePage" options={["Walk-in", "Phone", "WhatsApp", "Facebook", "Referral"].map((s) => [s, s])} />
            <Input label="City" name="city" />
            <Input label="Follow up on" name="followUpOn" type="date" />
            <Input label="Notes" name="notes" wide />
          </ActionForm>
        </details>
      </Card>

      <p className="mb-3 flex flex-wrap gap-3 text-[14px]">
        {[["", "All"], ["due", "Follow-up due"], ...statuses].map(([v, t]) => (
          <Link key={v} href={v ? `/admin/inquiries?status=${v}` : "/admin/inquiries"} className={(status ?? "") === v ? "font-semibold text-olive underline" : "text-muted"}>
            {t}
          </Link>
        ))}
      </p>

      {!rows.length && <p className="text-muted">No inquiries here.</p>}
      {rows.map((r) => (
        <Card key={r.id}>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p><b>{r.name}</b> · <a href={`tel:${r.phone}`} className="link-quiet">{r.phone}</a> · {r.course}</p>
              <p className="text-[13px] text-muted">
                {[r.createdAt?.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" }), r.city, r.background, r.batch, r.slot, r.sourcePage].filter(Boolean).join(" · ")}
              </p>
              {r.message && <p className="text-[14px]">“{r.message}”</p>}
            </div>
            {r.studentId ? (
              <Link href={`/admin/students/${r.studentId}`} className="link-quiet text-[14px] text-olive">View student</Link>
            ) : (
              <Link href={`/admin/students/new?inquiry=${r.id}`} className="rounded border border-olive px-3 py-1 text-[14px] font-medium text-olive">Admit</Link>
            )}
          </div>
          <ActionForm action={updateInquiry} submit="Save" className={grid}>
            <input type="hidden" name="id" value={r.id} />
            <Select label="Status" name="status" defaultValue={r.status} options={statuses} />
            <Input label="Follow up on" name="followUpOn" type="date" defaultValue={r.followUpOn ?? ""} />
            <Input label="Notes" name="notes" defaultValue={r.notes ?? ""} />
          </ActionForm>
        </Card>
      ))}
    </>
  );
}
