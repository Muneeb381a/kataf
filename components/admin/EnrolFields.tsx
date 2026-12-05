"use client";

import { useState } from "react";
import { Input, Select } from "./ui";

type Course = { id: number; name: string; defaultFee: number | null };
type Batch = { id: number; courseId: number; label: string };

/** Course, batch and the fee agreed with this student. Picking a course fills in its default fee. */
export function EnrolFields({ courses, batches, date, initialCourse = "" }: { courses: Course[]; batches: Batch[]; date: string; initialCourse?: number | "" }) {
  const feeOf = (id: number | "") => String(courses.find((c) => c.id === id)?.defaultFee ?? "");
  const [course, setCourse] = useState<number | "">(initialCourse);
  const [fee, setFee] = useState(feeOf(initialCourse));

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
      <Input label="Admission fee (Rs.)" name="admissionFee" type="number" min={0} />
      <Input label="Course fee (Rs.)" name="courseFee" type="number" min={0} required value={fee} onChange={(e) => setFee(e.target.value)} />
      <Input label="Instalments" name="installments" type="number" min={1} max={36} defaultValue={1} required />
      <Input label="Discount (Rs.)" name="discount" type="number" min={0} />
      <Input label="Discount reason" name="discountReason" />
    </>
  );
}
