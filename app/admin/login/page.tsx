import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { Input } from "@/components/admin/ui";
import { AlKausarLogo } from "@/components/ui/Logo";
import { currentUser, homeFor } from "@/lib/admin/auth";
import { login } from "./actions";

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <main className="mx-auto flex min-h-screen max-w-[380px] flex-col justify-center px-6">
      <AlKausarLogo className="mx-auto h-28 w-28" />
      <h1 className="my-5 text-center text-[28px]">Office sign in</h1>
      <ActionForm action={login} submit="Sign in" className="grid gap-3">
        <Input label="Username" name="username" required autoComplete="username" />
        <Input label="Password" name="password" type="password" required autoComplete="current-password" />
      </ActionForm>
    </main>
  );
}
