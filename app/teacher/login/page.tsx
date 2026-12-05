import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { teacherLogin } from "@/app/admin/login/actions";
import { SignIn } from "@/components/admin/SignIn";
import { currentUser, homeFor } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Teacher sign in", robots: { index: false, follow: false } };

export default async function TeacherLogin() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  return <SignIn heading="Teacher sign in" action={teacherLogin} field={{ label: "Username", name: "username", type: "text" }} />;
}
