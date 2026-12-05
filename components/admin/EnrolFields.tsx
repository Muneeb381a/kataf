"use client";

import { useState } from "react";
import { schedule } from "@/lib/admin/fees";
import { Input, Select } from "./ui";

type Course = { id: number; name: string; defaultFee: number | null };
type Batch = { id: number; courseId: number; label: string };

/** Course, batch and the fee agreed with this student. Picking a course fills in its default fee. */
export function EnrolFields({ courses, batches, date, initialCourse = "" }: { courses: Course[]; batches: Batch[]; date: string; initialCourse?: number | "" }) {
  const feeOf = (id: number | "") => String(courses.find((c) => c.id === id)?.defaultFee ?? "");
  const [course, setCourse] = useState<number | "">(initialCourse);
  const [fee, setFee] = useState(feeOf(initialCourse));
  const [extra, setExtra] = useState({ admissionFee: "", discount: "", installments: "1" });
  const typed = (name: keyof typeof extra) => ({ name, value: extra[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setExtra({ ...extra, [name]: e.target.value }) });

  // A preview only, using the same arithmetic the server uses when it saves.
  const whole = (v: string) => Math.max(Math.trunc(Number(v)) || 0, 0);
  const parts = Math.min(Math.max(whole(extra.installments), 1), 36);
  const lines = schedule({ admittedOn: date, admissionFee: whole(extra.admissionFee), courseFee: whole(fee), discount: whole(extra.discount), installments: parts });
  const total = lines.reduce((n, l) => n + l.amount, 0);
  const first = lines.filter((l) => l.dueOn === date).reduce((n, l) => n + l.amount, 0);
  const monthly = lines.find((l) => l.kind === "course")?.amount ?? 0;
  const rs = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

  return (
    <>
      <Select
        label="Course"
        name="courseId"
        required
        value={course}
        onChange={(e) => {
          const next = e.target.value ? Number(e.target.value) : "";
          setCourse(next);
          setFee(feeOf(next));
        }}
        options={[["", "Choose"], ...courses.map((c): [number, string] => [c.id, c.name])]}
      />
      <Select label="Batch" name="batchId" options={[["", "Decide later"], ...batches.filter((b) => b.courseId === course).map((b): [number, string] => [b.id, b.label])]} />
      <Input label="Admission date" name="admittedOn" type="date" required defaultValue={date} />
      <Input label="Admission fee (Rs.)" type="number" min={0} {...typed("admissionFee")} />
      <Input label="Course fee (Rs.)" name="courseFee" type="number" min={0} required value={fee} onChange={(e) => setFee(e.target.value)} />
      <Input label="Instalments" type="number" min={1} max={36} required {...typed("installments")} />
      <Input label="Discount (Rs.)" type="number" min={0} {...typed("discount")} />
      <Input label="Discount reason" name="discountReason" />
      <div className="col-span-full grid gap-3 rounded-xl bg-[linear-gradient(120deg,#032a08,#0b7a1a)] p-4 text-white sm:grid-cols-3" aria-live="polite">
        {[
          ["Total fee", rs(total)],
          ["Due on admission", rs(first)],
          [parts > 1 ? `${parts} monthly instalments of` : "Course fee", rs(monthly)],
        ].map(([label, value]) => (
          <p key={label}>
            <span className="block text-[12px] uppercase tracking-[0.1em] text-white/70">{label}</span>
            <span className="font-serif text-[26px] leading-tight">{value}</span>
          </p>
        ))}
      </div>
    </>
  );
}
