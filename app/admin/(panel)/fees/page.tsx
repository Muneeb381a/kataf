import Link from "next/link";
import { Card, Table, Title, primaryLink } from "@/components/admin/ui";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { rupees, today } from "@/lib/admin/util";

/** Pakistani mobile numbers as typed (03xx...) turned into the form wa.me expects. */
const waNumber = (raw: string) => raw.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92");

export default async function Fees({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser();
  const show = (await searchParams).show ?? "overdue";
  const all = await openAccounts(user.instituteId);
  const now = today();
  const soon = new Date(Date.parse(now) + 7 * 86_400_000).toISOString().slice(0, 10);
  const lists = {
    overdue: all.filter((x) => x.account.overdue > 0),
    week: all.filter((x) => x.account.next && x.account.next.dueOn >= now && x.account.next.dueOn <= soon && !x.account.overdue),
    all,
  };
  const rows = [...(lists[show as keyof typeof lists] ?? lists.overdue)].sort((a, b) => a.account.next!.dueOn.localeCompare(b.account.next!.dueOn));
  const sum = (list: typeof all, key: "overdue" | "balance") => list.reduce((n, x) => n + x.account[key], 0);

  return (
    <>
      <Title action={<Link href="/admin/fees/day" className={primaryLink}>Day closing</Link>}>Fees due</Title>
      <p className="mb-3 text-[15px]">
        Overdue <b className="text-brand-red">{rupees(sum(all, "overdue"))}</b> · Total still to receive <b>{rupees(sum(all, "balance"))}</b>
      </p>
      <p className="mb-3 flex gap-4 text-[14px]">
        {[["overdue", "Overdue"], ["week", "Due in 7 days"], ["all", "All balances"]].map(([v, t]) => (
          <Link key={v} href={`/admin/fees?show=${v}`} className={show === v ? "font-semibold text-olive underline" : "text-muted"}>{t} ({lists[v as keyof typeof lists].length})</Link>
        ))}
      </p>
      <Card>
        <Table
          empty="Nothing here."
          head={["Student", "Course", "Next due", "Overdue", "Balance", "Remind"]}
          rows={rows.map((x) => {
            const amount = x.account.overdue || x.account.next!.due;
            const text = `Assalam o alaikum. Al-Kausar Computer Institute: ${x.name} (${x.rollNo}) ki ${x.course} fee ${rupees(amount)} ${x.account.overdue ? "baqi hai" : `${x.account.next!.dueOn} tak jama karni hai`}. Shukriya.`;
            return [
              <Link key="s" href={`/admin/students/${x.studentId}`} className="link-quiet font-medium">{x.name}<small className="block text-muted">{x.rollNo}{x.status !== "active" ? ` · ${x.status}` : ""}</small></Link>,
              x.course,
              x.account.next!.dueOn,
              x.account.overdue ? <b key="o" className="text-brand-red">{rupees(x.account.overdue)}</b> : "—",
              rupees(x.account.balance),
              <a key="w" href={`https://wa.me/${waNumber(x.whatsapp || x.phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="link-quiet text-olive">WhatsApp</a>,
            ];
          })}
        />
      </Card>
    </>
  );
}
