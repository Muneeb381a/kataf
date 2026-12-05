import { redirect } from "next/navigation";
import { SignIn } from "@/components/admin/SignIn";
import { currentUser, homeFor } from "@/lib/admin/auth";
import { login } from "./actions";

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  return <SignIn heading="Office sign in" action={login} field={{ label: "Username", name: "username", type: "text" }} />;
}
