import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/admin/login/actions";
import { AlKausarMark } from "@/components/ui/Logo";
import { requireMember } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Classes", robots: { index: false, follow: false } };

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireMember();
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[720px] flex-wrap items-center gap-4 px-4 py-3 text-[15px] font-medium">
          <AlKausarMark className="h-10 w-10" />
          <Link href="/teacher">{user.role === "teacher" ? "My batches" : "All batches"}</Link>
          {user.role !== "teacher" && <Link href="/admin">Office</Link>}
          <form action={logout} className="ml-auto flex items-center gap-3 text-[14px] font-normal text-muted">
            <span>{user.name}</span>
            <button className="link-quiet">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[720px] px-4 py-5">{children}</main>
    </div>
  );
}
