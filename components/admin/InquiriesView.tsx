import Link from "next/link";
import { Avatar, Chip, Disclosure, Empty, PageHead, card, pill, waNumber, type Tone } from "./kit";

export const inquiryStatuses: [string, string][] = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["visit", "Visit"],
  ["admitted", "Admitted"],
  ["lost", "Not interested"],
];
const toneOf: Record<string, Tone> = { new: "red", contacted: "amber", visit: "amber", admitted: "green", lost: "grey" };

export type Inquiry = {
  id: number;
  name: string;
  phone: string;
  course: string;
  details: string;
  message: string | null;
  status: string;
  followUp: { text: string; due: boolean } | null;
  notes: string | null;
  studentId: number | null;
  edit: React.ReactNode;
};

export function InquiriesView({ rows, status, counts, due, add }: { rows: Inquiry[]; status: string; counts: Record<string, number>; due: number; add: React.ReactNode }) {
  const total = Object.values(counts).reduce((n, v) => n + v, 0);
  const tabs: [string, string, number][] = [["", "All", total], ["due", "Follow-up due", due], ...inquiryStatuses.map(([v, t]): [string, string, number] => [v, t, counts[v] ?? 0])];

  return (
    <>
      <PageHead title="Inquiries" sub="Everyone who asked, from first message to admission." />
      <div className="mb-4">
        <Disclosure title="+ Add walk-in, phone or WhatsApp inquiry">{add}</Disclosure>
      </div>

      <nav className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7" aria-label="Filter inquiries">
        {tabs.map(([v, t, n]) => (
          <Link
            key={v}
            href={v ? `/admin/inquiries?status=${v}` : "/admin/inquiries"}
            aria-current={status === v ? "page" : undefined}
            className={`rounded-xl border px-3 py-2 ${status === v ? "border-olive bg-olive text-white" : "border-line bg-white hover:border-olive"}`}
          >
            <span className="block font-serif text-[24px] leading-none">{n}</span>
            <span className={`text-[12px] font-semibold ${status === v ? "text-white/80" : "text-muted"}`}>{t}</span>
          </Link>
        ))}
      </nav>

      {!rows.length && <Empty>No inquiries here.</Empty>}
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className={`${card} min-w-0 p-4`}>
            <div className="flex items-start gap-3">
              <Avatar name={r.name} tone={toneOf[r.status] ?? "grey"} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-[16px]">{r.name}</b>
                  <Chip tone={toneOf[r.status] ?? "grey"}>{inquiryStatuses.find(([v]) => v === r.status)?.[1] ?? r.status}</Chip>
                </p>
                <p className="text-[14px] font-semibold text-olive">{r.course}</p>
                <p className="text-[12.5px] text-muted">{r.details}</p>
              </div>
            </div>
            {r.message && <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-[13.5px] italic">“{r.message}”</p>}
            {r.notes && <p className="mt-2 text-[13.5px]"><b>Note:</b> {r.notes}</p>}
            {r.followUp && (
              <p className={`mt-2 text-[13px] font-semibold ${r.followUp.due ? "text-brand-red" : "text-muted"}`}>
                {r.followUp.due ? "● Follow up now" : "Follow up"} · {r.followUp.text}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2 border-t border-dashed border-line pt-3">
              <a href={`tel:${r.phone}`} className={pill}>Call {r.phone}</a>
              <a href={`https://wa.me/${waNumber(r.phone)}`} target="_blank" rel="noreferrer" className={pill}>WhatsApp</a>
              {r.studentId ? (
                <Link href={`/admin/students/${r.studentId}`} className={pill}>View student →</Link>
              ) : (
                <Link href={`/admin/students/new?inquiry=${r.id}`} className="rounded-full bg-olive px-4 py-1.5 text-[13.5px] font-semibold text-white">Admit →</Link>
              )}
              <Disclosure title="Update">{r.edit}</Disclosure>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
