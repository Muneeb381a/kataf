import { and, eq } from "drizzle-orm";
import { AdmissionSheet } from "@/components/admin/AdmissionSheet";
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
  return <AdmissionSheet options={options} inquiry={found[0]} action={admit} date={today()} />;
}
