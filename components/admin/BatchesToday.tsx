import Link from "next/link";
import { Chip, Empty, PageHead, Stat, card } from "./kit";

export type TodayBatch = { id: number; name: string; course: string; days: string; time: string; room: string | null; students: number; marked: boolean; kind: "Theory" | "Practical" | null };

export function BatchesToday({ title, rows }: { title: string; rows: TodayBatch[] }) {
  const done = rows.filter((r) => r.marked).length;
  return (
    <>
      <PageHead title={title} sub="Open a batch to mark today's class." />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Batches" value={rows.length} />
        <Stat label="Saved today" value={done} />
        <Stat label="Not saved yet" value={rows.length - done} tone={rows.length - done ? "amber" : "grey"} />
      </div>
      {!rows.length && <Empty>No batches yet. The office assigns them under Batches.</Empty>}
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <Link key={r.id} href={`/teacher/batches/${r.id}`} className={`${card} min-w-0 border-l-[8px] p-4 transition-transform hover:-translate-y-0.5 ${r.marked ? "border-l-olive" : "border-l-[#d97706]"}`}>
            <p className="flex items-start justify-between gap-2">
              <span className="font-serif text-[20px] leading-tight">{r.name}</span>
              <Chip tone={r.marked ? "green" : "amber"}>{r.marked ? "✓ saved" : "pending"}</Chip>
            </p>
            <p className="mt-1 text-[14px] font-semibold text-olive">{r.course}</p>
            <p className="text-[13px] text-muted">{[r.days, r.time, r.room].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 flex items-center justify-between gap-2 text-[13px]">
              <span><b>{r.students}</b> {r.students === 1 ? "student" : "students"}</span>
              {r.kind && <Chip tone={r.kind === "Theory" ? "green" : "amber"}>{`Today: ${r.kind}`}</Chip>}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
