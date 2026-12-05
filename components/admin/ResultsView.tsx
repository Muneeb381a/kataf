import Link from "next/link";
import { Bar, Chip, Empty, card, pill, type Tone } from "./kit";
import { primaryLink } from "./ui";

export type Result = {
  enrollmentId: number;
  student: { id: number; name: string; rollNo: string };
  course: string;
  marks: { text: string; percent: number | null };
  attendance: number | null;
  work: { title: string; due: string; state: string; tone: Tone }[];
  checks: { text: string; ok: boolean }[];
  certificate: React.ReactNode;
  internship: React.ReactNode;
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className={`${card} min-w-0 p-4 md:p-5`}>
    <h2 className="mb-3 text-[20px]">{title}</h2>
    {children}
  </section>
);

export function ResultsView(r: Result) {
  const met = r.checks.filter((c) => c.ok).length;
  return (
    <>
      <header className={`${card} mb-4 overflow-hidden`}>
        <div className="h-3 bg-[linear-gradient(90deg,#065a10_70%,#c40d10_70%)]" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 md:p-5">
          <div>
            <h1 className="text-[28px] leading-tight">{r.student.name}</h1>
            <p className="text-[14px] text-muted">
              <Link href={`/admin/students/${r.student.id}`} className="link-quiet font-mono">{r.student.rollNo}</Link> · {r.course}
            </p>
          </div>
          <div className="flex gap-6">
            {([["Marks", r.marks.percent], ["Attendance", r.attendance]] as const).map(([label, n]) => (
              <p key={label} className="text-center">
                <span className="block font-serif text-[32px] leading-none text-olive">{n === null ? "—" : `${n}%`}</span>
                <span className="text-[12px] font-semibold text-muted">{label}</span>
              </p>
            ))}
          </div>
          <Link href={`/admin/results/${r.enrollmentId}/print`} className={primaryLink}>Print result card</Link>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Section title={`Results · ${r.marks.text}`}>
          {!r.work.length ? (
            <Empty>No assignments yet.</Empty>
          ) : (
            <ul className="divide-y divide-dashed divide-line">
              {r.work.map((w, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold">{w.title}</span>
                    <span className="block text-[12.5px] text-muted">due {w.due}</span>
                  </span>
                  <Chip tone={w.tone}>{w.state}</Chip>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className="min-w-0 space-y-4">
          <Section title={`Certificate · ${met} of ${r.checks.length} requirements`}>
            <Bar value={r.checks.length ? met / r.checks.length : 0} tone={met === r.checks.length ? "green" : "amber"} />
            <ul className="my-3 space-y-1.5">
              {r.checks.map((c) => (
                <li key={c.text} className="flex gap-2 text-[14.5px]">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white ${c.ok ? "bg-[#15803d]" : "bg-brand-red"}`}>{c.ok ? "✓" : "✗"}</span>
                  {c.text}
                </li>
              ))}
            </ul>
            {r.certificate}
          </Section>
          <Section title="Internship">{r.internship}</Section>
        </div>
      </div>
      <p className="mt-4">
        <Link href="/admin/certificates" className={pill}>← All certificates</Link>
      </p>
    </>
  );
}
