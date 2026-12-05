import { and, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { EnrolFields } from "@/components/admin/EnrolFields";
import { StudentFields } from "@/components/admin/StudentFields";
import { PageHead, Step } from "@/components/admin/kit";
import { grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { enrolOptions } from "@/lib/admin/options";
import { today } from "@/lib/admin/util";
import { admit } from "../actions";

export default async function NewAdmission({ searchParams }: { searchParams: Promise<{ inquiry?: string }> }) {
  const user = await requireUser();
  const inquiryId = Number((await searchParams).inquiry) || 0;
  const a = schema.applications;
  const [found, options] = await Promise.all([
    inquiryId ? db().select().from(a).where(and(eq(a.id, inquiryId), eq(a.instituteId, user.instituteId))) : Promise.resolve([]),
    enrolOptions(user.instituteId),
  ]);
  const inquiry = found[0];

  return (
    <>
      <PageHead title="New admission" sub={inquiry ? `From the inquiry of ${inquiry.name}. Fields marked * are needed.` : "Fields marked * are needed. The roll number is given automatically."} />
      <ActionForm action={admit} submit="Admit student">
        {inquiry && <input type="hidden" name="inquiryId" value={inquiry.id} />}
        <Step n={1} title="Student" hint="Write names as they should appear on the certificate">
          <div className={grid}>
            <StudentFields v={inquiry && { name: inquiry.name, phone: inquiry.phone, city: inquiry.city }} />
          </div>
        </Step>
        <Step n={2} title="Course and fee" hint="The fee can be different for each student">
          <div className={grid}>
            <EnrolFields {...options} date={today()} initialCourse={options.courses.find((c) => c.name === inquiry?.course)?.id ?? ""} />
          </div>
        </Step>
      </ActionForm>
    </>
  );
}
