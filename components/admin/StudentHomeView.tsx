import Link from "next/link";
import { Bar, Chip, Disclosure, Empty, card } from "./kit";

export type MyCourse = {
  id: number;
  course: string;
  batch: string;
  attendance: number | null;
  min: number;
  fee: { left: string; overdue: string | null; next: string | null; paid: number };
  payments: { no: string; date: string; method: string; amount: string }[];
  certificate: { code: string } | null;
  checks: { text: string; ok: boolean }[];
  internship: string | null;
  modules: { name: string; state: "done" | "doing" | "todo"; link: string | null }[];
};

export function StudentHomeView({ courses }: { courses: MyCourse[] }) {
  if (!courses.length) return <Empty>You are not enrolled on a course yet.</Empty>;
  return (
    <>
      {courses.map((c) => {
        const low = c.attendance !== null && c.attendance < c.min;
        const done = c.modules.filter((m) => m.state === "done").length;
        return (
          <article key={c.id} className={`${card} mb-5 overflow-hidden`}>
            <header className="border-b border-line bg-white px-4 py-3">
              <h2 className="text-[23px] leading-tight">{c.course}</h2>
              <p className="text-[13.5px] text-muted">{c.batch}</p>
            </header>
            <div className="p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-paper p-3">
                  <p className="text-[12.5px] font-semibold text-muted">My attendance</p>
                  <p className={`mb-2 font-serif text-[30px] leading-tight ${low ? "text-brand-red" : "text-olive"}`}>{c.attendance === null ? "No classes yet" : `${c.attendance}%`}</p>
                  <Bar value={(c.attendance ?? 0) / 100} tone={low ? "red" : "green"} />
                  <p className="mt-1 text-[12px] text-muted">Certificate needs {c.min}%</p>
                </div>
                <div className="rounded-xl bg-paper p-3">
                  <p className="text-[12.5px] font-semibold text-muted">Fee left to pay</p>
                  <p className={`mb-2 font-serif text-[30px] leading-tight ${c.fee.overdue ? "text-brand-red" : ""}`}>{c.fee.left}</p>
                  <Bar value={c.fee.paid} />
                  <p className="mt-1 text-[12px] text-muted">
                    {c.fee.overdue && <b className="text-brand-red">{c.fee.overdue} overdue · </b>}
                    {c.fee.next ? `next due ${c.fee.next}` : "all paid"}
                  </p>
                </div>
              </div>

              {c.certificate ? (
                <div className="mt-3 rounded-xl border-[3px] border-olive p-1">
                  <p className="rounded-lg border border-brand-red/50 px-3 py-3 text-center">
                    <span className="block font-serif text-[19px] italic">Your certificate is ready</span>
                    <span className="block font-mono text-[13px]">{c.certificate.code}</span>
                    <Link href={`/verify/${c.certificate.code}`} className="link-quiet text-[14px] text-olive">Open verify page</Link>
                    <span className="block text-[12.5px] text-muted">Collect the printed copy from the office.</span>
                  </p>
                </div>
              ) : null}
              {c.internship && <p className="mt-3"><Chip tone="amber">{c.internship}</Chip></p>}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-dashed border-line pt-3">
                {!c.certificate && (
                  <Disclosure title={`Certificate: ${c.checks.filter((x) => x.ok).length} of ${c.checks.length} met`}>
                    <ul className="space-y-1.5 text-[14px]">
                      {c.checks.map((x) => (
                        <li key={x.text} className={x.ok ? "text-olive" : "text-brand-red"}>{x.ok ? "✓" : "✗"} {x.text}</li>
                      ))}
                    </ul>
                  </Disclosure>
                )}
                <Disclosure title={`Syllabus: ${done} of ${c.modules.length}`}>
                  <ol className="divide-y divide-dashed divide-line">
                    {c.modules.map((m, i) => (
                      <li key={m.name} className="flex items-center gap-2.5 py-2 text-[14px]">
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${m.state === "done" ? "bg-[#15803d] text-white" : m.state === "doing" ? "bg-[#fdf0dc] text-[#8a4b00]" : "bg-[#e8ece7] text-muted"}`}>
                          {m.state === "done" ? "✓" : i + 1}
                        </span>
                        <span className="min-w-0 flex-1">{m.name}{m.state === "doing" && <small className="text-muted"> · in progress</small>}</span>
                        {m.link && <a href={m.link} target="_blank" rel="noreferrer" className="link-quiet text-olive">Notes</a>}
                      </li>
                    ))}
                  </ol>
                </Disclosure>
                {c.payments.length > 0 && (
                  <Disclosure title={`My payments (${c.payments.length})`}>
                    <ul className="divide-y divide-dashed divide-line text-[14px]">
                      {c.payments.map((p) => (
                        <li key={p.no} className="flex justify-between gap-3 py-2">
                          <span>{p.date}<small className="block text-muted">{p.no} · {p.method}</small></span>
                          <b>{p.amount}</b>
                        </li>
                      ))}
                    </ul>
                  </Disclosure>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </>
  );
}
