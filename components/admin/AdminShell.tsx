import Link from "next/link";
import { logout } from "@/app/admin/login/actions";
import { SideNav, type NavGroup } from "./SideNav";

/** The office frame: menu on the left, page on the right. */
export function AdminShell({ user, children }: { user: { name: string; role: string }; children: React.ReactNode }) {
  const admin = user.role === "admin";
  const groups: NavGroup[] = [
    { title: "Overview", links: [["/admin", "Dashboard", "home"], ...(admin ? ([["/admin/reports", "Reports", "chart"]] as NavGroup["links"]) : [])] },
    {
      title: "Students",
      links: [
        ["/admin/inquiries", "Inquiries", "inbox"],
        ["/admin/students", "Students", "users"],
        ["/teacher", "Attendance", "check"],
        ["/admin/attendance", "Absences", "bell"],
        ["/admin/certificates", "Certificates", "award"],
      ],
    },
    {
      title: "Money",
      links: [
        ["/admin/fees", "Fees", "cash"],
        ["/admin/receipts", "Receipts", "receipt"],
        ["/admin/expenses", "Expenses", "wallet"],
        ...(admin ? ([["/admin/salaries", "Salaries", "wallet"]] as NavGroup["links"]) : []),
      ],
    },
    {
      title: "Setup",
      links: [
        ["/admin/batches", "Batches", "layers"],
        ["/admin/courses", "Courses", "book"],
        ...(admin ? ([["/admin/users", "Users", "key"]] as NavGroup["links"]) : []),
      ],
    },
  ];

  return (
    <div className="app-shell min-h-screen bg-[#f4f6f3] lg:flex">
      <SideNav groups={groups}>
        <p className="truncate text-[14px] font-semibold">{user.name}</p>
        <p className="flex justify-between text-[13px] text-muted">
          <span className="capitalize">{user.role}</span>
          <button form="sign-out" className="font-medium text-brand-red underline underline-offset-4">Sign out</button>
        </p>
        <form id="sign-out" action={logout} />
      </SideNav>
      <div className="min-w-0 flex-1">
        <div className="no-print flex flex-wrap items-center justify-end gap-2 border-b border-line bg-white px-4 py-2.5 lg:px-8">
          <p className="mr-auto text-[14px] text-muted">
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" })}
          </p>
          <Link href="/admin/fees" className="rounded-md border border-line px-3 py-1.5 text-[14px] font-medium hover:border-olive">Receive fee</Link>
          <Link href="/admin/students/new" className="rounded-md bg-olive px-3 py-1.5 text-[14px] font-medium text-white">+ New admission</Link>
        </div>
        <main className="mx-auto max-w-[1180px] px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
