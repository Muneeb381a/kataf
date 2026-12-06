import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { Chip, Empty, PageHead, card } from "@/components/admin/kit";
import { db, schema } from "@/lib/admin/db";
import { requireStudent } from "@/lib/admin/student-auth";
import { labTracks } from "@/lib/db/schema";
import { levelNames, trackLook, trackNames } from "@/lib/labs";

const tone = { easy: "green", medium: "amber", hard: "red" } as const;

function Ring({ value, size = 96 }: { value: number; size?: number }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${Math.round(value * 100)}% solved`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e3ebe2" strokeWidth="9" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#065a10" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-[#16301b] font-serif" fontSize="22">
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

export default async function Labs() {
  const student = await requireStudent();
  const { labExercises: x, labProgress: p } = schema;
  const [exercises, mine] = await Promise.all([
    db().select().from(x).where(and(eq(x.instituteId, student.instituteId), eq(x.active, true))).orderBy(asc(x.position), asc(x.id)),
    db().select({ exerciseId: p.exerciseId, passed: p.passed }).from(p).where(eq(p.studentId, student.id)),
  ]);
  const solved = new Set(mine.filter((m) => m.passed).map((m) => m.exerciseId));
  const tracks = labTracks.filter((t) => exercises.some((e) => e.track === t));
  const nextUp = exercises.find((e) => !solved.has(e.id));
  const done = exercises.filter((e) => solved.has(e.id)).length;

  return (
    <>
      <PageHead title="Labs" sub="Practice coding right here. Write code, press Run, and the checks tell you what is right." />
      {!exercises.length && <Empty>No exercises yet. Your teacher will add them soon.</Empty>}
      {exercises.length > 0 && (
        <div className={`${card} mb-5 flex flex-wrap items-center gap-5 p-5`}>
          <Ring value={done / exercises.length} />
          <div className="min-w-0 flex-1">
            <p className="font-serif text-[22px] leading-tight">{done === exercises.length ? "All exercises solved. Brilliant!" : done ? "Keep going, you are doing well." : "Start your first exercise."}</p>
            <p className="mt-1 text-[14px] text-muted">{done} of {exercises.length} solved across {tracks.length} subjects</p>
          </div>
          {nextUp && (
            <Link href={`/student/labs/${nextUp.id}`} className="rounded-xl bg-olive px-5 py-3 text-[15px] font-semibold text-white">
              {done ? "Continue" : "Start"}: {nextUp.title} →
            </Link>
          )}
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {tracks.map((track) => {
          const list = exercises.filter((e) => e.track === track);
          const look = trackLook[track];
          const got = list.filter((e) => solved.has(e.id)).length;
          return (
            <section key={track} className={`${card} min-w-0 overflow-hidden`}>
              <div className="flex items-center gap-3 px-4 py-3.5" style={{ background: look.soft }}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-[14px] font-bold text-white" style={{ background: look.color }} aria-hidden="true">
                  {look.tag}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-serif text-[20px] leading-tight">{trackNames[track]}</h2>
                  <p className="text-[12.5px] text-muted">{got} of {list.length} solved</p>
                </div>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-white/80">
                  <div className="h-full rounded-full" style={{ width: `${(got / list.length) * 100}%`, background: look.color }} />
                </div>
              </div>
              <ul className="divide-y divide-line">
                {list.map((e, i) => (
                  <li key={e.id}>
                    <Link href={`/student/labs/${e.id}`} className="flex items-center gap-3 px-4 py-3 text-[15px] hover:bg-[#f6f9f5]">
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12.5px] font-bold ${solved.has(e.id) ? "bg-olive text-white" : "border border-line text-muted"}`} aria-hidden="true">
                        {solved.has(e.id) ? "✓" : i + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{e.title}</span>
                      <Chip tone={tone[e.level]}>{levelNames[e.level]}</Chip>
                      <span className="sr-only">{solved.has(e.id) ? "solved" : "not solved yet"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
