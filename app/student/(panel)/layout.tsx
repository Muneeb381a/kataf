import type { Metadata } from "next";
import Link from "next/link";
import { studentLogout } from "@/app/student/login/actions";
import { AlKausarMark } from "@/components/ui/Logo";
import { requireStudent } from "@/lib/admin/student-auth";

export const metadata: Metadata = { title: "Student portal", robots: { index: false, follow: false } };

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The password page must stay reachable with a temporary password, so each page enforces that itself.
  const student = await requireStudent({ allowTemporary: true });
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[720px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-[15px] font-medium">
          <AlKausarMark className="h-10 w-10" />
          <Link href="/student">My courses</Link>
          <Link href="/student/assignments">Assignments</Link>
          <Link href="/student/password">Password</Link>
          <form action={studentLogout} className="ml-auto flex items-center gap-3 text-[14px] font-normal text-muted">
            <span>{student.rollNo}</span>
            <button className="link-quiet">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[720px] px-4 py-5">{children}</main>
    </div>
  );
}
