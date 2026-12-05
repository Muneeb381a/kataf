import Link from "next/link";
import { Chip, Empty, PageHead, card, type Tone } from "./kit";
import { inputCls } from "./ui";

export type StudentRow = { id: number; rollNo: string; name: string; father: string; phone: string; wa: string; courses: string[]; status: string; overdue: string | null };

const statusTone: Record<string, Tone> = { active: "green", completed: "amber", frozen: "grey", dropped: "red" };

export function StudentsView({ rows, counts, status, q, limit }: { rows: StudentRow[]; counts: Record<string, number>; status: string; q: string; limit: number }) {
  const total = Object.values(counts).reduce((n, v) => n + v, 0);
  const href = (value: string) => {
    const p = new URLSearchParams({ ...(value && { status: value }), ...(q && { q }) }).toString();
    return p ? `/admin/students?${p}` : "/admin/students";
  };

  return (
    <>
      <PageHead title="Students" sub={`${total} on the register`} />

      <form className={`${card} mb-4 flex flex-wrap items-center gap-2 p-3`}>
        {status && <input type="hidden" name="status" value={status} />}
        <input className={`${inputCls} min-w-0 flex-1`} name="q" defaultValue={q} placeholder="Search name, father, roll no, phone or CNIC" aria-label="Search students" />
        <button className="rounded-md bg-olive px-5 py-2 text-[15px] font-medium text-white">Search</button>
        <nav className="flex w-full flex-wrap gap-2 pt-1" aria-label="Filter by status">
          {["", "active", "completed", "frozen", "dropped"].map((v) => (
            <Link
              key={v}
              href={href(v)}
              aria-current={status === v ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-[13px] font-semibold capitalize ${status === v ? "border-olive bg-olive text-white" : "border-line text-muted hover:border-olive hover:text-olive"}`}
            >
              {v || "All"} <span className="opacity-70">{v ? (counts[v] ?? 0) : total}</span>
            </Link>
          ))}
        </nav>
      </form>

      {!rows.length ? (
        <Empty>{q || status ? "No student matches this search." : "No students yet. Start with a new admission."}</Empty>
      ) : (
        <ul className={`${card} divide-y divide-dashed divide-line`}>
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-paper/70">
              <Link href={`/admin/students/${r.id}`} className="group flex min-w-[220px] flex-1 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-olive-tint font-serif text-[18px] text-olive-deep" aria-hidden="true">
                  {r.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold group-hover:text-olive">{r.name}</span>
                  <span className="block truncate text-[12.5px] text-muted">
                    <span className="font-mono">{r.rollNo}</span> · {r.father}
                  </span>
                </span>
              </Link>
              <p className="w-full truncate text-[13.5px] sm:w-[240px]">{r.courses.join(", ") || <span className="text-muted">No course</span>}</p>
              <p className="w-[130px] text-[13.5px]">
                <a href={`https://wa.me/${r.wa}`} target="_blank" rel="noreferrer" className="link-quiet" title="Open in WhatsApp">{r.phone}</a>
              </p>
              <p className="flex flex-wrap gap-1.5 sm:w-[190px] sm:justify-end">
                {r.overdue && <Chip tone="red">{r.overdue} overdue</Chip>}
                <Chip tone={statusTone[r.status] ?? "grey"}>{r.status}</Chip>
              </p>
            </li>
          ))}
        </ul>
      )}
      {rows.length === limit && <p className="mt-2 text-[13px] text-muted">Showing the latest {limit}. Search to find others.</p>}
    </>
  );
}
