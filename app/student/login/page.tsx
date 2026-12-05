import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/admin/SignIn";
import { currentStudent } from "@/lib/admin/student-auth";
import { studentLogin } from "./actions";

export const metadata: Metadata = { title: "Student sign in", robots: { index: false, follow: false } };

export default async function StudentLogin() {
  if (await currentStudent()) redirect("/student");
  return (
    <SignIn
      heading="Student sign in"
      action={studentLogin}
      field={{ label: "Email", name: "email", type: "email" }}
      help="No password, or forgot it? Ask the office for a new one."
    />
  );
}
