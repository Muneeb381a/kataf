import { asc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { rupees } from "@/lib/admin/util";
import { updateCourse } from "./actions";

export default async function Courses() {
  const user = await requireUser();
  const rows = await db().select().from(schema.courses).where(eq(schema.courses.instituteId, user.instituteId)).orderBy(asc(schema.courses.id));
  return (
    <>
      <Title>Courses</Title>
      <p className="mb-4 text-[15px] text-muted">The default fee is filled in at admission and can be changed for each student.</p>
      {rows.map((c) => (
        <Card key={c.id} title={c.name}>
          <p className="mb-3 text-[14px] text-muted">
            {c.track} · {c.weeks ?? "?"} weeks · {c.defaultFee ? rupees(c.defaultFee) : "no default fee"}
          </p>
          {user.role === "admin" && (
            <ActionForm action={updateCourse} submit="Save" className={grid}>
              <input type="hidden" name="id" value={c.id} />
              <Input label="Default fee (Rs.)" name="defaultFee" type="number" min={0} defaultValue={c.defaultFee ?? ""} />
              <Select label="Open for admission" name="active" defaultValue={c.active ? "yes" : "no"} options={[["yes", "Yes"], ["no", "No"]]} />
            </ActionForm>
          )}
        </Card>
      ))}
    </>
  );
}
