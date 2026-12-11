import { asc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/admin/ActionForm";
import { UsersView } from "@/components/admin/UsersView";
import { Input, Select, grid } from "@/components/admin/ui";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { addUser, resetPassword, setUserActive } from "./actions";

export default async function Users() {
  const user = await requireUser("admin");
  const u = schema.users;
  const rows = await db()
    .select({ id: u.id, name: u.name, username: u.username, role: u.role, active: u.active })
    .from(u)
    .where(eq(u.instituteId, user.instituteId))
    .orderBy(asc(u.id));

  return (
    <UsersView
      add={
        <ActionForm action={addUser} submit="Add user" resetOnOk className={grid}>
          <Input label="Name" name="name" required />
          <Input label="Username" name="username" required autoComplete="off" />
          <Input label="Password" name="password" type="password" required minLength={10} autoComplete="new-password" />
          <Select label="Role" name="role" options={[["office", "Office"], ["teacher", "Teacher"], ["admin", "Admin"]]} />
        </ActionForm>
      }
      rows={rows.map((r) => ({
        ...r,
        you: r.id === user.id,
        toggle:
          r.id !== user.id ? (
            <>
              <ActionForm action={setUserActive} submit={r.active ? "Disable" : "Enable"}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="active" value={r.active ? "no" : "yes"} />
              </ActionForm>
              <details className="open:w-full">
                <summary className="link-quiet cursor-pointer text-[13px]">New password</summary>
                <ActionForm action={resetPassword} submit="Save password" resetOnOk className="mt-2 flex flex-wrap items-end gap-3">
                  <input type="hidden" name="id" value={r.id} />
                  {/* Shown as typed, so the admin can read it out without a typing mistake. */}
                  <Input label={`New password for ${r.username}`} name="password" required minLength={10} autoComplete="off" autoCapitalize="none" spellCheck={false} />
                </ActionForm>
              </details>
            </>
          ) : undefined,
      }))}
    />
  );
}
