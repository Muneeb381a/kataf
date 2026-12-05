import Link from "next/link";
import { and, count, eq, inArray, lte } from "drizzle-orm";
import { Title, primaryLink } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { today } from "@/lib/admin/util";

export default async function Dashboard() {
  const user = await requireUser();
  const { applications: a, students: s, batches: b } = schema;
  const mine = eq(a.instituteId, user.instituteId);

  const [[fresh], [due], [active], [running]] = await Promise.all([
    db().select({ n: count() }).from(a).where(and(mine, eq(a.status, "new"))),
    db().select({ n: count() }).from(a).where(and(mine, lte(a.followUpOn, today()), inArray(a.status, ["new", "contacted", "visit"]))),
    db().select({ n: count() }).from(s).where(and(eq(s.instituteId, user.instituteId), eq(s.status, "active"))),
    db().select({ n: count() }).from(b).where(and(eq(b.instituteId, user.instituteId), eq(b.status, "running"))),
  ]);

  const cards = [
    ["New inquiries", fresh.n, "/admin/inquiries?status=new"],
    ["Follow-ups due", due.n, "/admin/inquiries?status=due"],
    ["Active students", active.n, "/admin/students"],
    ["Running batches", running.n, "/admin/batches"],
  ] as const;

  return (
    <>
      <Title action={<Link href="/admin/students/new" className={primaryLink}>New admission</Link>}>Dashboard</Title>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, n, href]) => (
          <Link key={label} href={href} className="rounded border border-line bg-white p-5 hover:border-olive">
            <p className="font-serif text-[40px] leading-none text-olive">{n}</p>
            <p className="mt-2 text-[15px] text-muted">{label}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
