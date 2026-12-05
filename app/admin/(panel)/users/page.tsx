import { asc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Select, Title, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { addUser, setUserActive } from "./actions";

export default async function Users() {
  const user = await requireUser("admin");
  const u = schema.users;
  const rows = await db()
    .select({ id: u.id, name: u.name, username: u.username, role: u.role, active: u.active })
    .from(u)
    .where(eq(u.instituteId, user.instituteId))
    .orderBy(asc(u.id));

  return (
    <>
      <Title>Users</Title>
      <p className="mb-4 text-[15px] text-muted">Admin and office sign in at /admin/login. Teachers sign in at /teacher/login.</p>
      <Card title="Add staff">
        <ActionForm action={addUser} submit="Add user" resetOnOk className={grid}>
          <Input label="Name" name="name" required />
          <Input label="Username" name="username" required autoComplete="off" />
          <Input label="Password" name="password" type="password" required minLength={10} autoComplete="new-password" />
          <Select label="Role" name="role" options={[["office", "Office"], ["teacher", "Teacher"], ["admin", "Admin"]]} />
        </ActionForm>
      </Card>
      {rows.map((r) => (
        <Card key={r.id}>
          <p className="mb-2"><b>{r.name}</b> · {r.username} · {r.role} · {r.active ? "active" : "disabled"}</p>
          {r.id !== user.id && (
            <ActionForm action={setUserActive} submit={r.active ? "Disable" : "Enable"}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="active" value={r.active ? "no" : "yes"} />
            </ActionForm>
          )}
        </Card>
      ))}
    </>
  );
}
