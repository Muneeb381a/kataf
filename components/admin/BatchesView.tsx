import Link from "next/link";
import { WeekPlan } from "./WeekPlan";
import type { Day, Kind } from "@/lib/timetable";
import { Bar, Chip, Disclosure, Empty, PageHead, Stat, card, pill, type Tone } from "./kit";

export type BatchCard = { id: number; name: string; course: string; gender: "men" | "women"; days: string; time: string; teacher: string | null; room: string | null; startsOn: string | null; seats: number; taken: number; status: "upcoming" | "running" | "finished"; edit: React.ReactNode; plan: string; todayKind: Kind | null };

const toneOf: Record<BatchCard["status"], Tone> = { running: "green", upcoming: "amber", finished: "grey" };
const order = ["running", "upcoming", "finished"] as const;

export function BatchesView({ rows, add, today }: { rows: BatchCard[]; add: React.ReactNode; today?: Day }) {
  const live = rows.filter((r) => r.status !== "finished");
  const free = live.reduce((n, r) => n + Math.max(r.seats - r.taken, 0), 0);
  return (
    <>
      <PageHead title="Batches" sub="Timings, teacher and seats for each class." />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Running" value={rows.filter((r) => r.status === "running").length} />
        <Stat label="Upcoming" value={rows.filter((r) => r.status === "upcoming").length} tone="amber" />
        <Stat label="Free seats" value={free} tone="grey" />
      </div>
      <WeekPlan today={today} />
      <div className="mb-4">
        <Disclosure title="+ New batch" open={!rows.length}>{add}</Disclosure>
      </div>
      {!rows.length && <Empty>No batches yet.</Empty>}
      <div className="grid items-start gap-3 md:grid-cols-2">
        {order.flatMap((s) => rows.filter((r) => r.status === s)).map((r) => (
          // A timetable slip: the time is what staff look for first.
          <article key={r.id} className={`${card} min-w-0 overflow-hidden ${r.status === "finished" ? "opacity-70" : ""}`}>
            <header className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-white ${r.status === "running" ? "bg-olive" : r.status === "upcoming" ? "bg-[#b45f04]" : "bg-[#5d695d]"}`}>
              <span className="font-serif text-[19px]">{r.time}</span>
              <span className="text-[12.5px] font-semibold">{r.days}</span>
            </header>
            <div className="p-4">
              <p className="flex items-start justify-between gap-2">
                <span className="font-serif text-[21px] leading-tight">{r.name}</span>
                <Chip tone={toneOf[r.status]}>{r.status}</Chip>
              </p>
              <p className="text-[14px] font-semibold text-olive">{r.course} · {r.gender === "men" ? "Men" : "Women"}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
                {r.todayKind && r.status === "running" && <Chip tone={r.todayKind === "Theory" ? "green" : "amber"}>{`Today: ${r.todayKind}`}</Chip>}
                {r.plan}
              </p>
              <p className="text-[13px] text-muted">{[r.teacher ?? "No teacher yet", r.room, r.startsOn && `starts ${r.startsOn}`].filter(Boolean).join(" · ")}</p>
              <p className="mb-1 mt-3 flex justify-between text-[13px]">
                <span>{r.taken} of {r.seats} seats filled</span>
                <b className={r.taken >= r.seats ? "text-brand-red" : ""}>{r.taken >= r.seats ? "Full" : `${r.seats - r.taken} free`}</b>
              </p>
              <Bar value={r.taken / Math.max(r.seats, 1)} tone={r.taken >= r.seats ? "red" : "green"} />
              <div className="mt-3 flex flex-wrap gap-2 border-t border-dashed border-line pt-3">
                <Link href={`/teacher/batches/${r.id}`} className={pill}>Attendance and syllabus →</Link>
                <Disclosure title="Edit">{r.edit}</Disclosure>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
