import { and, asc, count, desc, eq, inArray, lte } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { InquiriesView, inquiryStatuses } from "@/components/admin/InquiriesView";
import { Input, Select, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { today } from "@/lib/admin/util";
import { addInquiry, updateInquiry } from "./actions";

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser();
  const { status = "" } = await searchParams;
  const a = schema.applications;
  const mine = eq(a.instituteId, user.instituteId);
  const waiting = and(lte(a.followUpOn, today()), inArray(a.status, ["new", "contacted", "visit"]));
  const filter = status === "due" ? waiting : inquiryStatuses.some(([v]) => v === status) ? eq(a.status, status) : undefined;
  const [rows, courses, counts, [due]] = await Promise.all([
    db().select().from(a).where(and(mine, filter)).orderBy(desc(a.id)).limit(100),
    db().select().from(schema.courses).where(eq(schema.courses.instituteId, user.instituteId)).orderBy(asc(schema.courses.id)),
    db().select({ status: a.status, n: count() }).from(a).where(mine).groupBy(a.status),
    db().select({ n: count() }).from(a).where(and(mine, waiting)),
  ]);

  return (
    <InquiriesView
      status={status}
      due={due.n}
      counts={Object.fromEntries(counts.map((c) => [c.status, c.n]))}
      add={
        <ActionForm action={addInquiry} submit="Add inquiry" resetOnOk className={grid}>
          <Input label="Name" name="name" required />
          <Input label="Phone" name="phone" required />
          <Select label="Course" name="course" options={[...courses.map((c): [string, string] => [c.name, c.name]), ["Not sure", "Not sure"]]} />
          <Select label="Source" name="sourcePage" options={["Walk-in", "Phone", "WhatsApp", "Facebook", "Referral"].map((s) => [s, s])} />
          <Input label="City" name="city" />
          <Input label="Follow up on" name="followUpOn" type="date" />
          <Input label="Notes" name="notes" wide />
        </ActionForm>
      }
      rows={rows.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        course: r.course,
        details: [r.createdAt?.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi" }), r.city, r.background, r.batch, r.slot, r.sourcePage].filter(Boolean).join(" · "),
        message: r.message,
        status: r.status,
        followUp:
          r.followUpOn && !["admitted", "lost"].includes(r.status) ? { text: r.followUpOn, due: r.followUpOn <= today() } : null,
        notes: r.notes,
        studentId: r.studentId,
        edit: (
          <ActionForm action={updateInquiry} submit="Save" className="grid gap-3">
            <input type="hidden" name="id" value={r.id} />
            <Select label="Status" name="status" defaultValue={r.status} options={inquiryStatuses} />
            <Input label="Follow up on" name="followUpOn" type="date" defaultValue={r.followUpOn ?? ""} />
            <Input label="Notes" name="notes" defaultValue={r.notes ?? ""} />
          </ActionForm>
        ),
      }))}
    />
  );
}
