import { changePassword } from "@/app/student/login/actions";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Input, Title } from "@/components/admin/ui";
import { requireStudent } from "@/lib/admin/student-auth";

export default async function Password() {
  const student = await requireStudent({ allowTemporary: true });
  return (
    <>
      <Title>{student.mustChange ? "Set your own password" : "Change password"}</Title>
      <Card>
        <ActionForm action={changePassword} submit="Save password" className="grid gap-3">
          <Input label={student.mustChange ? "Temporary password" : "Current password"} name="current" type="password" required autoComplete="current-password" />
          <Input label="New password (8 characters or more)" name="next" type="password" required minLength={8} autoComplete="new-password" />
          <Input label="New password again" name="again" type="password" required minLength={8} autoComplete="new-password" />
        </ActionForm>
      </Card>
    </>
  );
}
