import Link from "next/link";
import { and, desc, eq, ilike, isNotNull, isNull, or } from "drizzle-orm";
import { Card, Table, Title, inputCls } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { receiptNo } from "@/lib/admin/fees";
import { rupees } from "@/lib/admin/util";

export default async function Receipts({ searchParams }: { searchParams: Promise<{ q?: string; pending?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80);
  const { receipts: r, enrollments: e, students: s } = schema;
  const number = Number(q?.replace(/^r-?/i, ""));
  const term = `%${q?.replace(/[%_\\]/g, "\\$&")}%`;
  const match = q
    ? or(ilike(s.name, term), ilike(s.rollNo, term), ilike(r.txnRef, term), Number.isInteger(number) && number > 0 && number < 1e9 ? eq(r.number, number) : undefined)
    : undefined;
  const rows = await db()
    .select({ r, name: s.name, rollNo: s.rollNo })
    .from(r)
    .innerJoin(e, eq(e.id, r.enrollmentId))
    .innerJoin(s, eq(s.id, e.studentId))
    .where(and(eq(r.instituteId, user.instituteId), match, sp.pending ? and(isNotNull(r.cancelRequestedBy), isNull(r.cancelledAt)) : undefined))
    .orderBy(desc(r.number))
    .limit(100);

  return (
    <>
      <Title action={<Link href={sp.pending ? "/admin/receipts" : "/admin/receipts?pending=1"} className="link-quiet text-olive">{sp.pending ? "Show all" : "Waiting for cancel approval"}</Link>}>
        Receipts
      </Title>
      <form className="mb-4 flex gap-2">
        <input className={inputCls} name="q" defaultValue={q} placeholder="Receipt no, student, roll no or transaction ID" aria-label="Search receipts" />
        <button className="rounded border border-olive px-4 text-olive">Search</button>
      </form>
      <Card>
        <Table
          empty="No receipts found."
          head={["Receipt", "Date", "Student", "Method", "Amount", "Status"]}
          rows={rows.map((x) => [
            <Link key="l" href={`/admin/receipts/${x.r.id}`} className="link-quiet font-medium">{receiptNo(x.r.number)}</Link>,
            x.r.paidOn,
            `${x.name} (${x.rollNo})`,
            x.r.method,
            rupees(x.r.amount),
            x.r.cancelledAt ? <span key="s" className="text-brand-red">Cancelled</span> : x.r.cancelRequestedBy ? "Cancel requested" : "OK",
          ])}
        />
      </Card>
    </>
  );
}
