import Link from "next/link";
import { card, pill } from "./kit";
import { primaryLink } from "./ui";

export function ReceiptSlip({
  id,
  no,
  amount,
  words,
  student,
  course,
  lines,
  cancelled,
  cancel,
}: {
  id: number;
  no: string;
  amount: string;
  words: string;
  student: { id: number; name: string; rollNo: string };
  course: string;
  lines: [string, string][];
  cancelled: string | null;
  cancel: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[620px]">
      <p className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/receipts" className={pill}>← All receipts</Link>
        <Link href={`/admin/receipts/${id}/print`} className={primaryLink}>Print receipt</Link>
      </p>
      <article className={`${card} overflow-hidden`}>
        <div className="h-3 bg-[linear-gradient(90deg,#065a10_70%,#c40d10_70%)]" />
        <div className="p-5 text-center md:p-6">
          <h1 className="font-mono text-[14px] font-semibold uppercase tracking-[0.14em] text-muted">Receipt {no}</h1>
          <p className={`mt-1 font-serif text-[44px] leading-tight md:text-[48px] ${cancelled ? "text-muted line-through" : "text-olive"}`}>{amount}</p>
          <p className="text-[13.5px] italic text-muted">{words}</p>
          {cancelled && (
            <>
              <p className="mx-auto mt-3 w-fit -rotate-3 rounded border-[3px] border-brand-red px-4 py-1 font-bold uppercase tracking-[0.2em] text-brand-red">Cancelled</p>
              <p className="mt-2 text-[13.5px] text-brand-red">{cancelled}</p>
            </>
          )}
        </div>
        <div className="border-t-2 border-dashed border-line px-5 py-4 md:px-6">
          <p className="mb-2">
            <Link href={`/admin/students/${student.id}`} className="link-quiet font-semibold">{student.name}</Link>
            <span className="text-muted"> · {student.rollNo} · {course}</span>
          </p>
          <dl className="space-y-1 text-[14.5px]">
            {lines.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
      {cancel && <div className="mt-4">{cancel}</div>}
    </div>
  );
}
