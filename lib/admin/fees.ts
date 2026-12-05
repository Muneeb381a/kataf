// Pure fee arithmetic, in whole rupees. No imports, so it can be tested on its own.

export type ChargeKind = "admission" | "course" | "certificate" | "other";
export type Charge = { id?: number; kind: ChargeKind; label: string; amount: number; dueOn: string };

/** Adds months to a YYYY-MM-DD date, keeping inside the target month (31 Jan + 1 = 28/29 Feb). */
export function addMonths(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

/** Admission fee now, course fee in monthly instalments. The discount comes off the course fee first. */
export function schedule(e: { admittedOn: string; admissionFee: number; courseFee: number; discount: number; installments: number }): Charge[] {
  const course = Math.max(e.courseFee - e.discount, 0);
  const admission = Math.max(e.admissionFee - Math.max(e.discount - e.courseFee, 0), 0);
  const out: Charge[] = [];
  if (admission) out.push({ kind: "admission", label: "Admission fee", amount: admission, dueOn: e.admittedOn });
  const base = Math.floor(course / e.installments);
  const extra = course - base * e.installments;
  for (let i = 0; i < e.installments; i++) {
    const amount = base + (i < extra ? 1 : 0);
    if (!amount) continue;
    const label = e.installments === 1 ? "Course fee" : `Course fee, instalment ${i + 1} of ${e.installments}`;
    out.push({ kind: "course", label, amount, dueOn: addMonths(e.admittedOn, i) });
  }
  return out;
}

/** Money received is applied to the oldest due charge first. Cancelled receipts are simply left out of `paid`. */
export function ledger<T extends Charge>(charges: T[], paid: number, today: string) {
  let left = paid;
  const lines = [...charges]
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || (a.id ?? 0) - (b.id ?? 0))
    .map((c) => {
      const got = Math.min(left, c.amount);
      left -= got;
      return { ...c, paid: got, due: c.amount - got };
    });
  const total = charges.reduce((n, c) => n + c.amount, 0);
  const overdue = lines.filter((l) => l.dueOn < today).reduce((n, l) => n + l.due, 0);
  const dueNow = lines.filter((l) => l.dueOn <= today).reduce((n, l) => n + l.due, 0);
  const next = lines.find((l) => l.due > 0) ?? null;
  return { lines, total, paid, balance: total - paid, overdue, dueNow, next };
}

const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function words(n: number): string {
  if (n < 20) return ones[n];
  if (n < 100) return [tens[Math.floor(n / 10)], ones[n % 10]].filter(Boolean).join(" ");
  for (const [size, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"], [100, "Hundred"]] as const) {
    if (n >= size) return [words(Math.floor(n / size)), name, words(n % size)].filter(Boolean).join(" ");
  }
  return "";
}

export const inWords = (n: number) => `Rupees ${n === 0 ? "Zero" : words(n)} only`;

export const receiptNo = (n: number) => `R-${String(n).padStart(5, "0")}`;
export const methods = ["Cash", "Bank transfer", "Easypaisa", "JazzCash"] as const;
