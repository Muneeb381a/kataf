import { Avatar, Chip, PageHead, card, type Tone } from "./kit";

export type Staff = { id: number; name: string; username: string; role: "admin" | "office" | "teacher"; active: boolean; you: boolean; toggle?: React.ReactNode };

const roles: Record<Staff["role"], { tone: Tone; can: string }> = {
  admin: { tone: "red", can: "Everything, including salaries, reports and approvals" },
  office: { tone: "green", can: "Admissions, fees, receipts and certificates" },
  teacher: { tone: "amber", can: "Own batches: attendance, syllabus and marks" },
};

export function UsersView({ rows, add }: { rows: Staff[]; add: React.ReactNode }) {
  return (
    <>
      <PageHead title="Users" sub="Admin and office sign in at /admin/login. Teachers sign in at /teacher/login." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {(Object.keys(roles) as Staff["role"][]).map((r) => (
          <div key={r} className={`${card} p-4`}>
            <p className="flex items-center justify-between">
              <Chip tone={roles[r].tone}>{r}</Chip>
              <span className="font-serif text-[26px] leading-none">{rows.filter((x) => x.role === r && x.active).length}</span>
            </p>
            <p className="mt-2 text-[13px] leading-snug text-muted">{roles[r].can}</p>
          </div>
        ))}
      </div>
      <section className={`${card} mb-4 p-4 md:p-5`}>
        <h2 className="mb-3 text-[20px]">Add staff</h2>
        {add}
      </section>
      <ul className={`${card} divide-y divide-dashed divide-line`}>
        {rows.map((r) => (
          <li key={r.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${r.active ? "" : "opacity-60"}`}>
            <Avatar name={r.name} tone={roles[r.role].tone} />
            <div className="min-w-[150px] flex-1">
              <p className="font-semibold">{r.name} {r.you && <span className="text-[12px] font-normal text-muted">(you)</span>}</p>
              <p className="font-mono text-[12.5px] text-muted">{r.username}</p>
            </div>
            <Chip tone={roles[r.role].tone}>{r.role}</Chip>
            <Chip tone={r.active ? "green" : "grey"}>{r.active ? "active" : "disabled"}</Chip>
            {r.toggle}
          </li>
        ))}
      </ul>
    </>
  );
}
