import { Chip, PageHead, Stat, card } from "./kit";

export type CourseCard = {
  id: number;
  name: string;
  about: string;
  track: string;
  weeks: number | null;
  fee: string | null;
  open: boolean;
  students: number;
  batches: number;
  modules: string[];
  /** The admin's fee form. */
  edit?: React.ReactNode;
};

export function CoursesView({ courses }: { courses: CourseCard[] }) {
  const open = courses.filter((c) => c.open).length;
  const noFee = courses.filter((c) => !c.fee).length;
  const tracks = [...new Set(courses.map((c) => c.track))].sort((a, b) => (a === "beginner" ? -1 : b === "beginner" ? 1 : 0));

  return (
    <>
      <PageHead title="Courses" sub="The default fee is filled in at admission and can be changed for each student." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Courses" value={courses.length} note={`${open} open for admission`} />
        <Stat label="Active students" value={courses.reduce((n, c) => n + c.students, 0)} note="across all courses" />
        <Stat label="Running batches" value={courses.reduce((n, c) => n + c.batches, 0)} tone="amber" />
        <Stat label="Without a fee" value={noFee} note={noFee ? "set it below" : "all set"} tone={noFee ? "red" : "grey"} />
      </div>

      {tracks.map((track) => (
        <section key={track} className="mb-7">
          <h2 className="mb-3 flex items-center gap-3 font-serif text-[20px] italic capitalize text-brand-red">
            {track}
            <span className="h-px flex-1 bg-brand-red/25" />
          </h2>
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {courses
              .filter((c) => c.track === track)
              .map((c) => (
                <article key={c.id} className={`${card} overflow-hidden ${c.open ? "" : "opacity-75"}`}>
                  {/* A book cover: spine on the left, title on the front. */}
                  <header className={`relative min-h-[128px] border-l-[10px] p-4 pl-5 text-white ${track === "beginner" ? "border-[#032a08] bg-[linear-gradient(135deg,#065a10,#0b7a1a)]" : "border-[#5c0000] bg-[linear-gradient(135deg,#8f0a0c,#c40d10)]"}`}>
                    <span className="pointer-events-none absolute -bottom-6 right-2 font-serif text-[96px] italic leading-none text-white/10" aria-hidden="true">
                      {c.name.charAt(0)}
                    </span>
                    <p className="mb-2 flex justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
                      <span>{c.weeks ? `${c.weeks} weeks` : "Duration not set"}</span>
                      <span>{c.open ? "● Open" : "○ Closed"}</span>
                    </p>
                    <h3 className="relative text-[23px] leading-tight">{c.name}</h3>
                  </header>
                  <div className="p-4">
                    {c.about && <p className="mb-3 text-[13.5px] leading-snug text-muted">{c.about}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {c.fee ? <p className="font-serif text-[24px] leading-none">{c.fee}</p> : <Chip tone="red">No default fee</Chip>}
                      <p className="text-[13px] text-muted">
                        <b className="text-ink">{c.students}</b> {c.students === 1 ? "student" : "students"} · <b className="text-ink">{c.batches}</b> {c.batches === 1 ? "batch" : "batches"}
                      </p>
                    </div>
                    {c.modules.length > 0 && (
                      <details className="mt-3 border-t border-dashed border-line pt-3">
                        <summary className="cursor-pointer text-[14px] font-semibold text-olive">Syllabus · {c.modules.length} modules ▾</summary>
                        <ol className="mt-2 space-y-1 text-[13.5px]">
                          {c.modules.map((m, i) => (
                            <li key={m} className="flex gap-2">
                              <span className="w-5 shrink-0 text-right font-serif italic text-brand-red">{i + 1}</span>
                              {m}
                            </li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {c.edit && (
                      <details className="mt-3 border-t border-dashed border-line pt-3">
                        <summary className="cursor-pointer text-[14px] font-semibold text-olive">Change fee or admission ▾</summary>
                        <div className="mt-3">{c.edit}</div>
                      </details>
                    )}
                  </div>
                </article>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
