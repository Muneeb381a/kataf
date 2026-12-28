"use client";

import { useState } from "react";
import type { EnrolOptions } from "@/lib/admin/options";
import { FeeFields } from "./FeeFields";
import { Select } from "./ui";

/** Course, batch and the fee agreed with this student, for adding a course to a student who is already admitted. */
export function EnrolFields({ courses, batches, date }: EnrolOptions & { date: string }) {
  const [course, setCourse] = useState<number | "">("");
  return (
    <>
      <Select
        label="Course"
        name="courseId"
        required
        value={course}
        onChange={(e) => setCourse(e.target.value ? Number(e.target.value) : "")}
        options={[["", "Choose"], ...courses.map((c): [number, string] => [c.id, c.name])]}
      />
      <Select label="Batch" name="batchId" options={[["", "Decide later"], ...batches.filter((b) => b.courseId === course).map((b): [number, string] => [b.id, b.label])]} />
      <FeeFields courseKey={course} defaultFee={courses.find((c) => c.id === course)?.defaultFee ?? null} date={date} />
    </>
  );
}
