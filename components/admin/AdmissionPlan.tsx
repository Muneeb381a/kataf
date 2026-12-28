"use client";

import { useState } from "react";
import type { EnrolOptions } from "@/lib/admin/options";
import { FormSection } from "./kit";
import { FeeFields } from "./FeeFields";
import { Tick } from "./AdmissionParts";

const rs = (n: number | null) => (n ? `Rs. ${n.toLocaleString("en-PK")}` : "");

/**
 * Parts 3, 4 and 7 of the form: course, batch and fee depend on one another, so they live together.
 * Parts 5 and 6 are passed in as children and drawn between them, as on the printed form.
 */
export function AdmissionPlan({ courses, batches, date, initialCourse, children }: EnrolOptions & { date: string; initialCourse: number | ""; children: React.ReactNode }) {
  const [course, setCourse] = useState<number | "">(initialCourse);
  const [batch, setBatch] = useState("");
  const chosen = courses.find((c) => c.id === course);

  const list = (track: string, label: string) => (
    <div>
      <p className="border border-line bg-[#eef7ef] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.05em] text-olive">{label}</p>
      <ul className="divide-y divide-dashed divide-line border border-t-0 border-line">
        {courses
          .filter((c) => c.track === track)
          .map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <Tick
                name="courseId"
                value={c.id}
                required
                checked={course === c.id}
                onChange={() => {
                  setCourse(c.id);
                  setBatch("");
                }}
              >
                {c.name}
              </Tick>
              <span className="shrink-0 text-right text-[12px] leading-tight text-muted">
                {c.weeks ? `${c.weeks} weeks` : ""}
                {c.defaultFee ? <span className="block">{rs(c.defaultFee)}</span> : null}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );

  const slots = (gender: "men" | "women", label: string) => {
    const rows = batches.filter((b) => b.courseId === course && b.gender === gender);
    return (
      <div>
        <p className="border border-line bg-[#eef7ef] px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.05em] text-olive">{label}</p>
        <ul className="divide-y divide-dashed divide-line border border-t-0 border-line">
          {rows.length === 0 && <li className="px-3 py-2 text-[13.5px] text-muted">No open batch yet.</li>}
          {rows.map((b) => (
            <li key={b.id} className="px-3 py-2">
              <Tick name="batchId" value={b.id} checked={batch === String(b.id)} onChange={() => setBatch(String(b.id))}>
                <span>
                  {b.name}
                  <span className="block text-[12px] text-muted">{b.when}</span>
                </span>
              </Tick>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <>
      <FormSection n={3} title="Course applied for" note="Tick one">
        <div className="grid gap-3 md:grid-cols-2">
          {list("beginner", "Basic courses")}
          {list("advanced", "Advanced courses")}
        </div>
      </FormSection>

      <FormSection n={4} title="Batch and timing" note="Separate batches for men and women">
        {!chosen ? (
          <p className="rounded-md border border-dashed border-line px-3 py-4 text-center text-[14px] text-muted">Choose a course above to see its batches.</p>
        ) : (
          <>
            <p className="mb-2 text-[13.5px] text-muted">
              Batches for <b className="text-ink">{chosen.name}</b>
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {slots("men", "Men's batch")}
              {slots("women", "Women's batch")}
            </div>
            <div className="mt-3">
              <Tick name="batchId" value="" checked={batch === ""} onChange={() => setBatch("")}>
                Decide the batch later
              </Tick>
            </div>
          </>
        )}
      </FormSection>

      {children}

      <FormSection n={7} title="Fee and payment" note="For the office">
        <div className="rounded-lg border-2 border-brand-red bg-white">
          <h4 className="rounded-t-[5px] bg-brand-red px-3 py-1.5 text-center font-sans text-[13px] font-bold uppercase tracking-[0.12em] text-white">Fee agreed with this student</h4>
          <div className="grid p-3.5 md:p-4">
            <FeeFields courseKey={course} defaultFee={chosen?.defaultFee ?? null} date={date} />
          </div>
        </div>
      </FormSection>
    </>
  );
}
