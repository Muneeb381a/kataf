import Link from "next/link";
import { Chip, Empty, PageHead, card } from "./kit";
import { inputCls } from "./ui";

export type Slip = { id: number; no: string; date: string; name: string; rollNo: string; method: string; amount: string; state: "ok" | "requested" | "cancelled" };

export function ReceiptsView({ rows, q, pending, waiting }: { rows: Slip[]; q: string; pending: boolean; waiting: number }) {
  return (
    <>
      <PageHead title="Receipts" sub="Every payment, numbered. A receipt is never deleted, only cancelled.">
        <nav className="flex flex-wrap gap-2" aria-label="Filter receipts">
          {(
            [
              ["/admin/receipts", "All", !pending],
              ["/admin/receipts?pending=1", `Waiting for approval ${waiting}`, pending],
            ] as const
          ).map(([href, text, on]) => (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold ${on ? "border-olive bg-olive text-white" : "border-line bg-white text-muted hover:border-olive"}`}>
              {text}
            </Link>
          ))}
        </nav>
      </PageHead>

      <form className={`${card} mb-4 flex gap-2 p-3`}>
        {pending && <input type="hidden" name="pending" value="1" />}
        <input className={`${inputCls} min-w-0 flex-1`} name="q" defaultValue={q} placeholder="Receipt no, student, roll no or transaction ID" aria-label="Search receipts" />
        <button className="rounded-md bg-olive px-5 text-[15px] font-medium text-white">Search</button>
      </form>

      {!rows.length ? (
        <Empty>No receipts found.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            // A small paper slip: coloured head, tear line, details.
            <Link key={r.id} href={`/admin/receipts/${r.id}`} className={`${card} group min-w-0 overflow-hidden hover:border-olive`}>
              <div className={`flex items-center justify-between px-4 py-2 text-[12.5px] font-semibold text-white ${r.state === "cancelled" ? "bg-brand-red" : r.state === "requested" ? "bg-[#b45f04]" : "bg-olive"}`}>
                <span className="font-mono">{r.no}</span>
                <span>{r.date}</span>
              </div>
              <div className="px-4 py-3">
                <p className={`font-serif text-[26px] leading-tight ${r.state === "cancelled" ? "text-muted line-through" : ""}`}>{r.amount}</p>
                <p className="truncate text-[14.5px] font-semibold group-hover:text-olive">{r.name}</p>
                <p className="mt-2 flex items-center justify-between gap-2 border-t-2 border-dashed border-line pt-2 text-[12.5px] text-muted">
                  <span className="truncate">{r.rollNo} · {r.method}</span>
                  {r.state !== "ok" && <Chip tone={r.state === "cancelled" ? "red" : "amber"}>{r.state === "cancelled" ? "cancelled" : "cancel requested"}</Chip>}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
      {rows.length === 100 && <p className="mt-2 text-[13px] text-muted">Showing the latest 100. Search to find older ones.</p>}
    </>
  );
}
