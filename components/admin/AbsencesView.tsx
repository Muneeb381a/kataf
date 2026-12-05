import Link from "next/link";
import { Avatar, Bar, Chip, Empty, PageHead, Stat, card } from "./kit";

export type Absentee = { id: number; studentId: number; name: string; rollNo: string; batch: string; percent: number; streak: number; wa: string };

export function AbsencesView({ rows, min, watched }: { rows: Absentee[]; min: number; watched: number }) {
  return (
    <>
      <PageHead title="Absences" sub={`Active students below ${min}% attendance, or who missed 3 classes in a row.`} />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="To follow up" value={rows.length} tone={rows.length ? "red" : "grey"} />
        <Stat label="Missed 3 in a row" value={rows.filter((r) => r.streak >= 3).length} tone="amber" />
        <Stat label="Students watched" value={watched} />
      </div>
      {!rows.length ? (
        <Empty>Nobody to follow up. Everyone is attending.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id} className={`${card} min-w-0 p-4`}>
              <div className="flex items-center gap-3">
                <Avatar name={r.name} tone="red" />
                <Link href={`/admin/students/${r.studentId}`} className="min-w-0 flex-1 hover:text-olive">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="block truncate text-[12.5px] text-muted">{r.rollNo} · {r.batch}</span>
                </Link>
                <span className="font-serif text-[30px] leading-none text-brand-red">{r.percent}%</span>
              </div>
              <div className="mt-3">
                <Bar value={r.percent / 100} tone="red" />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                {r.streak > 0 ? <Chip tone={r.streak >= 3 ? "red" : "amber"}>{r.streak} missed in a row</Chip> : <Chip tone="grey">came last class</Chip>}
                <a href={r.wa} target="_blank" rel="noreferrer" className="rounded-full bg-olive px-4 py-1.5 text-[13.5px] font-semibold text-white">Message on WhatsApp</a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
