import { FeesView } from "@/components/admin/FeesView";
import { waNumber } from "@/components/admin/kit";
import { openAccounts } from "@/lib/admin/accounts";
import { requireUser } from "@/lib/admin/auth";
import { rupees, today } from "@/lib/admin/util";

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
    <FeesView
      show={show in lists ? show : "overdue"}
      tabs={[["overdue", "Overdue", lists.overdue.length], ["week", "Due in 7 days", lists.week.length], ["all", "All balances", all.length]]}
      overdue={rupees(sum(all, "overdue"))}
      balance={rupees(sum(all, "balance"))}
      week={rupees(lists.week.reduce((n, x) => n + x.account.next!.due, 0))}
      rows={rows.map((x) => {
        const amount = x.account.overdue || x.account.next!.due;
        const text = `Assalam o alaikum. Al-Kausar Computer Institute: ${x.name} (${x.rollNo}) ki ${x.course} fee ${rupees(amount)} ${x.account.overdue ? "baqi hai" : `${x.account.next!.dueOn} tak jama karni hai`}. Shukriya.`;
        return {
          id: x.id,
          studentId: x.studentId,
          name: x.name,
          rollNo: x.rollNo,
          course: x.course,
          status: x.status,
          nextDue: x.account.next!.dueOn,
          overdue: x.account.overdue ? rupees(x.account.overdue) : null,
          balance: rupees(x.account.balance),
          paid: x.account.total ? x.account.paid / x.account.total : 0,
          wa: `https://wa.me/${waNumber(x.whatsapp || x.phone)}?text=${encodeURIComponent(text)}`,
        };
      })}
    />
  );
}
