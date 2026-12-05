import Link from "next/link";
import { logout } from "@/app/admin/login/actions";
import { AlKausarMark } from "@/components/ui/Logo";
import { requireUser } from "@/lib/admin/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const links = [
    ["/admin", "Dashboard"],
    ["/admin/inquiries", "Inquiries"],
    ["/admin/students", "Students"],
    ["/admin/fees", "Fees"],
    ["/admin/receipts", "Receipts"],
    ["/admin/expenses", "Expenses"],
    ["/teacher", "Attendance"],
    ["/admin/attendance", "Absences"],
    ["/admin/certificates", "Certificates"],
    ["/admin/batches", "Batches"],
    ["/admin/courses", "Courses"],
    ...(user.role === "admin" ? [["/admin/salaries", "Salaries"], ["/admin/reports", "Reports"], ["/admin/users", "Users"]] : []),
  ];
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <AlKausarMark className="h-10 w-10" />
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-medium">
            {links.map(([href, text]) => (
              <Link key={href} href={href} className="hover:text-olive">{text}</Link>
            ))}
          </nav>
          <form action={logout} className="ml-auto flex items-center gap-3 text-[14px] text-muted">
            <span>{user.name}</span>
            <button className="link-quiet">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-4 py-6">{children}</main>
    </>
  );
}
