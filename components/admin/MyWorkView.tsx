import Link from "next/link";
import { Bar, Chip, Empty, PageHead, card, type Tone } from "./kit";

export type Work = { key: string; id: number; title: string; course: string; due: string; total: number; final: boolean; state: string; tone: Tone };

export function MyWorkView({ rows, score }: { rows: Work[]; score: { got: number; of: number } | null }) {
  return (
    <>
      <PageHead title="Assignments" sub="Open one to send your work or read the teacher's feedback." />
      {score && (
        <div className={`${card} mb-4 p-4`}>
          <p className="flex items-baseline justify-between">
            <span className="text-[13px] font-semibold text-muted">Marks on checked work: {score.got} of {score.of}</span>
            <span className="font-serif text-[30px] text-olive">{Math.floor((score.got * 100) / score.of)}%</span>
          </p>
          <Bar value={score.got / score.of} />
        </div>
      )}
      {!rows.length && <Empty>No assignments yet.</Empty>}
      <div className="space-y-3">
        {rows.map((r) => (
          <Link key={r.key} href={`/student/assignments/${r.id}`} className={`${card} block p-4 hover:border-olive`}>
            <p className="flex flex-wrap items-start justify-between gap-2">
              <span className="font-serif text-[19px] leading-tight">{r.title}</span>
              <Chip tone={r.tone}>{r.state}</Chip>
            </p>
            <p className="mt-1 text-[13px] text-muted">{r.course} · due {r.due} · {r.total} marks</p>
            {r.final && <p className="mt-2"><Chip tone="red">Final project</Chip></p>}
          </Link>
        ))}
      </div>
    </>
  );
}
