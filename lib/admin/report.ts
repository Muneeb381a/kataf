// Pure helpers for money reports. No imports, so they can be tested on their own.

export const categories = ["Rent", "Electricity", "Internet", "Equipment", "Repair", "Stationery", "Marketing", "Refreshment", "Other"] as const;
/** Category of salary payments. They are entered only from the salaries page. */
export const SALARY = "Salary";

/** A YYYY-MM from the address bar, or `fallback` when it is not a real month. */
export const monthOr = (raw: string | null | undefined, fallback: string) => (raw && /^20\d\d-(0[1-9]|1[0-2])$/.test(raw) ? raw : fallback);

/** First and last day of a YYYY-MM month. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { from: `${month}-01`, to: `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}` };
}

/** The given month and the ones before it, newest first. */
export function lastMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7));
}

/** CSV that Excel opens correctly. Text that looks like a formula is defused. */
export function csv(head: string[], rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
