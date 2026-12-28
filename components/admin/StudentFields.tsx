import type { schema } from "@/lib/db";
import { AboutFields, AcademicTable, PaperTicks } from "./AdmissionParts";
import { Input, Select, grid } from "./ui";

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <fieldset className="col-span-full border-t border-dashed border-line pt-3 first:border-0 first:pt-0">
    <legend className="pr-3 font-serif text-[15px] italic text-brand-red">{title}</legend>
    <div className={grid}>{children}</div>
  </fieldset>
);

export function StudentFields({ v = {} }: { v?: Partial<typeof schema.students.$inferSelect> }) {
  const text = (name: keyof typeof v) => ({ name, defaultValue: (v[name] as string | null) ?? "" });
  return (
    <>
      <Group title="Identity">
        <Input label="Student name" {...text("name")} required />
        <Input label="Father's / guardian's name" {...text("fatherName")} required />
        <Select label="Gender" {...text("gender")} required options={[["", "Choose"], ["male", "Male"], ["female", "Female"]]} />
        <Input label="CNIC / B-Form" {...text("cnic")} />
        <Input label="Date of birth" type="date" {...text("dob")} />
        <Input label="Last qualification" {...text("qualification")} />
      </Group>
      <Group title="Contact">
        <Input label="Mobile number" {...text("phone")} required inputMode="tel" />
        <Input label="WhatsApp number" {...text("whatsapp")} inputMode="tel" />
        <Input label="Email (portal login)" type="email" {...text("email")} />
        <Input label="City" {...text("city")} />
        <Input label="Address" {...text("address")} wide />
      </Group>
      <Group title="Academic record">
        <div className="col-span-full">
          <AcademicTable v={v.academic} />
        </div>
      </Group>
      <Group title="About the student">
        <AboutFields v={v} />
        <PaperTicks v={v.documents} />
      </Group>
      <Group title="In case of emergency, and notes">
        <Input label="Emergency contact name" {...text("emergencyName")} />
        <Input label="Emergency phone" {...text("emergencyPhone")} inputMode="tel" />
        <Input label="Notes" {...text("notes")} wide />
      </Group>
    </>
  );
}
