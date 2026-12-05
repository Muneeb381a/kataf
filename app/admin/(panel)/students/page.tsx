import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { Card, Table, Title, inputCls, primaryLink } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const q = (await searchParams).q?.trim().slice(0, 80);
  const s = schema.students;
  const term = `%${q?.replace(/[%_\\]/g, "\\$&")}%`;
  const match = q ? or(...[s.name, s.fatherName, s.rollNo, s.phone, s.cnic].map((col) => ilike(col, term))) : undefined;
  const rows = await db().select().from(s).where(and(eq(s.instituteId, user.instituteId), match)).orderBy(desc(s.id)).limit(100);

  return (
    <>
      <Title action={<Link href="/admin/students/new" className={primaryLink}>New admission</Link>}>Students</Title>
      <form className="mb-4 flex gap-2">
        <input className={inputCls} name="q" defaultValue={q} placeholder="Search name, father, roll no, phone or CNIC" aria-label="Search students" />
        <button className="rounded border border-olive px-4 text-olive">Search</button>
      </form>
      <Card>
        <Table
          empty="No students found."
          head={["Roll no.", "Name", "Father", "Mobile", "Status"]}
          rows={rows.map((r) => [
            <Link key="l" href={`/admin/students/${r.id}`} className="link-quiet font-medium">{r.rollNo}</Link>,
            r.name,
            r.fatherName,
            r.phone,
            r.status,
          ])}
        />
      </Card>
    </>
  );
}
