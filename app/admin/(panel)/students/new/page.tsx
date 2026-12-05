import { and, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { EnrolFields } from "@/components/admin/EnrolFields";
import { StudentFields } from "@/components/admin/StudentFields";
import { Card, Title, grid } from "@/components/admin/ui";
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
      <Title>New admission</Title>
      <ActionForm action={admit} submit="Admit student">
        {inquiry && <input type="hidden" name="inquiryId" value={inquiry.id} />}
        <Card title="Student">
          <div className={grid}>
            <StudentFields v={inquiry && { name: inquiry.name, phone: inquiry.phone, city: inquiry.city }} />
          </div>
        </Card>
        <Card title="Course and fee">
          <div className={grid}>
            <EnrolFields {...options} date={today()} initialCourse={options.courses.find((c) => c.name === inquiry?.course)?.id ?? ""} />
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
