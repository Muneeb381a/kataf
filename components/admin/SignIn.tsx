import { ActionForm } from "@/components/admin/ActionForm";
import { Input } from "@/components/admin/ui";
import { AlKausarLogo } from "@/components/ui/Logo";
import type { FormState } from "@/lib/admin/util";

export function SignIn({
  heading,
  action,
  field,
  help,
}: {
  heading: string;
  action: (state: FormState, form: FormData) => Promise<FormState>;
  field: { label: string; name: string; type: string };
  help?: string;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[380px] flex-col justify-center px-6">
      <AlKausarLogo className="mx-auto h-28 w-28" />
      <h1 className="my-5 text-center text-[28px]">{heading}</h1>
      <ActionForm action={action} submit="Sign in" className="grid gap-3">
        <Input {...field} required autoComplete="username" />
        <Input label="Password" name="password" type="password" required autoComplete="current-password" />
      </ActionForm>
      {help && <p className="mt-4 text-center text-[14px] text-muted">{help}</p>}
    </main>
  );
}
