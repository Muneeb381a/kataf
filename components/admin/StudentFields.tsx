import type { schema } from "@/lib/db";
import { Input, Select } from "./ui";

export function StudentFields({ v = {} }: { v?: Partial<typeof schema.students.$inferSelect> }) {
  const text = (name: keyof typeof v) => ({ name, defaultValue: (v[name] as string | null) ?? "" });
  return (
    <>
      <Input label="Student name" {...text("name")} required />
      <Input label="Father's / guardian's name" {...text("fatherName")} required />
      <Select label="Gender" {...text("gender")} required options={[["", "Choose"], ["male", "Male"], ["female", "Female"]]} />
      <Input label="Mobile number" {...text("phone")} required inputMode="tel" />
      <Input label="WhatsApp number" {...text("whatsapp")} inputMode="tel" />
      <Input label="CNIC / B-Form" {...text("cnic")} />
      <Input label="Date of birth" type="date" {...text("dob")} />
      <Input label="Email" type="email" {...text("email")} />
      <Input label="City" {...text("city")} />
      <Input label="Address" {...text("address")} wide />
      <Input label="Last qualification" {...text("qualification")} />
      <Input label="Emergency contact name" {...text("emergencyName")} />
      <Input label="Emergency phone" {...text("emergencyPhone")} inputMode="tel" />
      <Input label="Notes" {...text("notes")} wide />
    </>
  );
}
