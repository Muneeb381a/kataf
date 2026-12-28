import { ActionForm } from "@/components/admin/ActionForm";
import { AboutFields, AcademicTable, PaperTicks, Tick } from "@/components/admin/AdmissionParts";
import { AdmissionPlan } from "@/components/admin/AdmissionPlan";
import { FormSection, FormSheet } from "@/components/admin/kit";
import { Input, grid } from "@/components/admin/ui";
import type { EnrolOptions } from "@/lib/admin/options";
import type { FormState } from "@/lib/admin/util";

type Inquiry = { id: number; name: string; phone: string; city: string | null; course: string };

/** The admission form, laid out like the printed one. */
export function AdmissionSheet({ options, inquiry, action, date }: { options: EnrolOptions; inquiry?: Inquiry; action: (state: FormState, form: FormData) => Promise<FormState>; date: string }) {
  const was = (v?: string | null) => ({ defaultValue: v ?? "" });

  return (
    <FormSheet title="Admission Form" meta={[["Roll no.", "given on saving"], ["Date", date]]}>
      <p className="mt-3 text-[13.5px] text-muted">
        {inquiry ? `From the inquiry of ${inquiry.name}. ` : ""}Fill it in as the student&apos;s own form. Fields marked * are needed. Write names as they should appear on the certificate.
      </p>
      <ActionForm action={action} submit="Admit student" className="[&_button]:mt-2 [&_button]:px-6 [&_button]:py-2.5 [&_button]:text-[16px]">
        {inquiry && <input type="hidden" name="inquiryId" value={inquiry.id} />}

        <FormSection n={1} title="Student information">
          <div className={grid}>
            <Input label="Full name" name="name" required {...was(inquiry?.name)} />
            <Input label="Father's / guardian's name" name="fatherName" required />
            <Input label="CNIC / B-Form" name="cnic" inputMode="numeric" />
            <Input label="Date of birth" name="dob" type="date" />
            <Input label="Mobile number" name="phone" required inputMode="tel" {...was(inquiry?.phone)} />
            <Input label="WhatsApp number" name="whatsapp" inputMode="tel" />
            <fieldset>
              <legend className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-muted">Gender *</legend>
              <div className="flex gap-6 py-1.5">
                <Tick name="gender" value="male" required>Male</Tick>
                <Tick name="gender" value="female" required>Female</Tick>
              </div>
            </fieldset>
            <Input label="Email (optional, portal login)" name="email" type="email" />
            <Input label="City" name="city" {...was(inquiry?.city)} />
            <Input label="Present address" name="address" wide />
          </div>
        </FormSection>

        <FormSection n={2} title="Academic record">
          <AcademicTable />
        </FormSection>

        <AdmissionPlan {...options} date={date} initialCourse={options.courses.find((c) => c.name === inquiry?.course)?.id ?? ""}>
          <FormSection n={5} title="About the student">
            <div className="grid gap-4">
              <AboutFields />
              <div className={grid}>
                <Input label="Emergency contact name" name="emergencyName" />
                <Input label="Emergency phone" name="emergencyPhone" inputMode="tel" />
                <Input label="Notes" name="notes" />
              </div>
            </div>
          </FormSection>

          <FormSection n={6} title="Papers received with the form">
            <PaperTicks />
          </FormSection>
        </AdmissionPlan>
      </ActionForm>
    </FormSheet>
  );
}
