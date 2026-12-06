import Link from "next/link";
import { Chip, Disclosure, Empty, PageHead, Stat, card } from "./kit";

export type LabRow = { id: number; track: string; level: string; title: string; active: boolean; solved: number; tried: number; edit: React.ReactNode };

export function LabsAdminView({ rows, students, add }: { rows: LabRow[]; students: number; add: React.ReactNode }) {
  const solvedAny = rows.filter((r) => r.solved > 0).length;
  return (
    <>
      <PageHead title="Labs" sub="Coding exercises students solve in their portal: HTML, CSS, JavaScript and PostgreSQL." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Exercises" value={rows.filter((r) => r.active).length} tone="grey" />
        <Stat label="Solved by someone" value={solvedAny} />
        <Stat label="Active students" value={students} tone="grey" />
      </div>
      <div className="mb-4">
        <Disclosure title="+ Add an exercise">{add}</Disclosure>
      </div>
      {!rows.length && <Empty>No exercises yet. Add the first one above.</Empty>}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className={`${card} min-w-0 p-4 ${r.active ? "" : "opacity-70"}`}>
            <div className="flex items-center gap-2">
              <Chip tone="grey">{r.track}</Chip>
              <Chip tone={r.level === "Easy" ? "green" : r.level === "Medium" ? "amber" : "red"}>{r.level}</Chip>
              <p className="min-w-0 flex-1 truncate font-semibold">{r.title}</p>
              {!r.active && <Chip tone="amber">hidden</Chip>}
            </div>
            <p className="mt-2 text-[13px] text-muted">
              Solved by {r.solved} of {students} students · {r.tried} tried
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/admin/labs/${r.id}`} target="_blank" rel="noopener" className="inline-block rounded-full bg-olive px-3.5 py-1.5 text-[13.5px] font-semibold text-white">▶ Try it</Link>
              <Disclosure title="Edit">{r.edit}</Disclosure>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
