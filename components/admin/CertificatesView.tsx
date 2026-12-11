import Link from "next/link";
import { Avatar, Bar, Chip, Empty, PageHead, Stat, card, pill } from "./kit";

export type Ready = { id: number; name: string; rollNo: string; course: string; batch: string; marks: number; attendance: number };
export type Issued = { id: number; enrollmentId: number | null; code: string; name: string; course: string; date: string; revoked: boolean };

const Heading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-3 mt-6 flex items-center gap-3 font-serif text-[20px] italic text-brand-red">
    {children}
    <span className="h-px flex-1 bg-brand-red/25" />
  </h2>
);

export function CertificatesView({ ready, issued }: { ready: Ready[]; issued: Issued[] }) {
  const revoked = issued.filter((x) => x.revoked).length;
  return (
    <>
      <PageHead title="Certificates" sub="Issued only when marks, attendance and fees are all in order. Each one can be verified online.">
        <Link href="/admin/certificates/sample/print" target="_blank" className={pill}>View sample design ↗</Link>
      </PageHead>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Ready to issue" value={ready.length} tone={ready.length ? "amber" : "grey"} />
        <Stat label="Valid certificates" value={issued.length - revoked} />
        <Stat label="Revoked" value={revoked} tone="grey" />
      </div>

      <Heading>Ready to issue</Heading>
      {!ready.length ? (
        <Empty>Nobody meets every rule yet. Open a student, then “Results, certificate and internship”, to see what is missing.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {ready.map((r) => (
            <article key={r.id} className={`${card} min-w-0 p-4`}>
              <div className="flex items-center gap-3">
                <Avatar name={r.name} tone="amber" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.name}</p>
                  <p className="truncate text-[12.5px] text-muted">{r.rollNo} · {r.course} · {r.batch}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-4">
                {([["Marks", r.marks], ["Attendance", r.attendance]] as const).map(([label, n]) => (
                  <div key={label}>
                    <p className="mb-1 flex justify-between text-[13px]"><span>{label}</span><b>{n}%</b></p>
                    <Bar value={n / 100} />
                  </div>
                ))}
              </div>
              <Link href={`/admin/results/${r.id}`} className="mt-3 inline-block rounded-full bg-olive px-4 py-1.5 text-[13.5px] font-semibold text-white">Review and issue →</Link>
            </article>
          ))}
        </div>
      )}

      <Heading>Issued</Heading>
      {!issued.length ? (
        <Empty>No certificates yet.</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {issued.map((x) => (
            // A small certificate: double border, like the printed one.
            <article key={x.id} className={`min-w-0 rounded-xl border-[3px] bg-white p-1 ${x.revoked ? "border-line opacity-70" : "border-olive"}`}>
              <div className={`h-full rounded-lg border px-4 py-3 text-center ${x.revoked ? "border-line" : "border-brand-red/50"}`}>
                <Chip tone={x.revoked ? "red" : "green"}>{x.revoked ? "Revoked" : "Valid"}</Chip>
                <p className="mt-2 truncate font-serif text-[21px] italic">{x.name}</p>
                <p className="text-[13.5px] font-semibold text-brand-red">{x.course}</p>
                <p className="mt-1 font-mono text-[12px] text-muted">{x.code} · {x.date}</p>
                <p className="mt-3 flex justify-center gap-2">
                  {x.enrollmentId && <Link href={`/admin/results/${x.enrollmentId}`} className={pill}>Record</Link>}
                  {!x.revoked && <Link href={`/admin/certificates/${x.id}/print`} className={pill}>Print</Link>}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
