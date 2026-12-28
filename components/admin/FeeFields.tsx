"use client";

import { useState } from "react";
import { discountReasons } from "@/lib/admin/admission";
import { ledger, methods, schedule } from "@/lib/admin/fees";
import { Input, Select } from "./ui";

const rs = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;
const whole = (v: string) => Math.max(Math.trunc(Number(v)) || 0, 0);
const dayName = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/**
 * The fee agreed with one student: fee, discount (rupees or percent), instalments, and the money taken today.
 * It shows the whole plan as it is typed, using the same arithmetic the server uses when it saves.
 * `courseKey` changes when another course is picked, which puts that course's usual fee back.
 */
export function FeeFields({ defaultFee, courseKey, date }: { defaultFee: number | null; courseKey: number | ""; date: string }) {
  const [seen, setSeen] = useState(courseKey);
  const [fee, setFee] = useState(String(defaultFee ?? ""));
  if (seen !== courseKey) {
    setSeen(courseKey);
    setFee(String(defaultFee ?? ""));
  }
  const [admittedOn, setAdmittedOn] = useState(date);
  const [admission, setAdmission] = useState("");
  const [parts, setParts] = useState("1");
  const [mode, setMode] = useState<"rs" | "pct">("rs");
  const [off, setOff] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState<string>("Cash");

  const courseFee = whole(fee);
  const admissionFee = whole(admission);
  const gross = courseFee + admissionFee;
  const discount = Math.min(mode === "pct" ? Math.round((Math.min(Number(off) || 0, 100) / 100) * gross) : whole(off), gross);
  const count = Math.min(Math.max(whole(parts), 1), 36);
  const lines = schedule({ admittedOn: admittedOn || date, admissionFee, courseFee, discount, installments: count });
  const total = lines.reduce((n, l) => n + l.amount, 0);
  const received = whole(paid);
  const plan = ledger(lines.map((l, i) => ({ ...l, id: i })), Math.min(received, total), admittedOn || date);
  const dueToday = lines.filter((l) => l.dueOn <= (admittedOn || date)).reduce((n, l) => n + l.amount, 0);
  const tooMuch = received > total;

  return (
    <div className="col-span-full grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Admission date" name="admittedOn" type="date" required value={admittedOn} onChange={(e) => setAdmittedOn(e.target.value)} />
        <Input label="Course fee (Rs.)" name="courseFee" type="number" min={0} required value={fee} onChange={(e) => setFee(e.target.value)} />
        <Input label="Admission fee (Rs.)" name="admissionFee" type="number" min={0} value={admission} onChange={(e) => setAdmission(e.target.value)} />
        <Input label="Instalments" name="installments" type="number" min={1} max={36} required value={parts} onChange={(e) => setParts(e.target.value)} />
      </div>
      <p className="-mt-2 text-[12.5px] text-muted">The course fee is split equally. The first instalment and the admission fee are due on the admission date, the rest every month after.</p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="mb-1 block text-[13px] font-medium text-muted">Discount</span>
          <div className="flex gap-2">
            <select aria-label="Discount in" value={mode} onChange={(e) => setMode(e.target.value as "rs" | "pct")} className="w-[84px] shrink-0 rounded-md border border-line bg-white px-2 py-2 text-[15px]">
              <option value="rs">Rs.</option>
              <option value="pct">%</option>
            </select>
            <input aria-label="Discount" type="number" min={0} max={mode === "pct" ? 100 : undefined} value={off} onChange={(e) => setOff(e.target.value)} className="w-full rounded-md border border-line bg-white px-3 py-2 text-[15px]" />
          </div>
          <input type="hidden" name="discount" value={discount} />
        </div>
        <p className="self-end rounded-md bg-paper px-3 py-2 text-[14px]">
          <span className="text-muted">Discount: </span>
          <b className={discount ? "text-brand-red" : ""}>{rs(discount)}</b>
          {mode === "pct" && off ? <span className="text-muted"> ({off}% of {rs(gross)})</span> : null}
        </p>
        <div className="sm:col-span-2">
          <Input label="Reason for the discount" name="discountReason" list="discount-reasons" required={discount > 0} />
          <datalist id="discount-reasons">
            {discountReasons.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-olive/50 bg-[#f3faf4] p-3.5">
        <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] font-semibold text-olive">
          Received today
          <span className="flex flex-wrap gap-2 text-[12.5px] font-semibold">
            {dueToday > 0 && dueToday < total && (
              <button type="button" onClick={() => setPaid(String(dueToday))} className="rounded-full border border-olive/40 bg-white px-3 py-0.5 hover:border-olive">
                Due today · {rs(dueToday)}
              </button>
            )}
            {total > 0 && (
              <button type="button" onClick={() => setPaid(String(total))} className="rounded-full border border-olive/40 bg-white px-3 py-0.5 hover:border-olive">
                Full fee · {rs(total)}
              </button>
            )}
            {received > 0 && (
              <button type="button" onClick={() => setPaid("")} className="rounded-full border border-line bg-white px-3 py-0.5 text-muted hover:border-brand-red hover:text-brand-red">
                Nothing yet
              </button>
            )}
          </span>
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Received now (Rs.)" name="paidNow" type="number" min={0} max={total || undefined} value={paid} onChange={(e) => setPaid(e.target.value)} />
          <Select label="Paid by" name="method" value={method} onChange={(e) => setMethod(e.target.value)} options={methods.map((m) => [m, m])} />
          <Input label={method === "Cash" ? "Transaction ID (not for cash)" : "Transaction ID *"} name="txnRef" required={received > 0 && method !== "Cash"} disabled={method === "Cash"} />
        </div>
        {tooMuch && <p className="mt-2 text-[13.5px] font-semibold text-brand-red">More than the total fee of {rs(total)}.</p>}
      </div>

      <div className="grid gap-3 rounded-xl bg-[linear-gradient(120deg,#032a08,#0b7a1a)] p-4 text-white sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        {(
          [
            ["Total fee", rs(total), discount ? `after ${rs(discount)} discount` : "no discount"],
            ["Received now", rs(Math.min(received, total)), received ? "a receipt is made" : "nothing taken yet"],
            ["Remaining", rs(plan.balance), plan.balance ? `${plan.lines.filter((l) => l.due > 0).length} payment(s) left` : "fully paid"],
            ["Next due", plan.next ? rs(plan.next.due) : "Nothing", plan.next ? dayName(plan.next.dueOn) : ""],
          ] as const
        ).map(([label, value, note]) => (
          <p key={label}>
            <span className="block text-[12px] uppercase tracking-[0.1em] text-white/70">{label}</span>
            <span className="font-serif text-[26px] leading-tight">{value}</span>
            <span className="block text-[12.5px] text-white/70">{note}</span>
          </p>
        ))}
      </div>

      {plan.lines.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-[#eef7ef] text-left text-[11.5px] uppercase tracking-[0.05em] text-olive">
                {["Payment", "Due on", "Amount", "Paid", "Left"].map((h) => (
                  <th key={h} className="border border-line px-2.5 py-1.5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plan.lines.map((l) => (
                <tr key={l.id} className={l.due === 0 ? "bg-[#f3faf4]" : ""}>
                  <td className="border border-line px-2.5 py-1.5">{l.label}</td>
                  <td className="border border-line px-2.5 py-1.5">{dayName(l.dueOn)}</td>
                  <td className="border border-line px-2.5 py-1.5">{rs(l.amount)}</td>
                  <td className="border border-line px-2.5 py-1.5 text-olive">{l.paid ? rs(l.paid) : "–"}</td>
                  <td className="border border-line px-2.5 py-1.5 font-semibold">{l.due ? rs(l.due) : "Paid"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
