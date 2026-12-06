import type { Metadata } from "next";
import { studentLogout } from "@/app/student/login/actions";
import { PortalShell } from "@/components/admin/PortalShell";
import { requireStudent } from "@/lib/admin/student-auth";

export const metadata: Metadata = { title: "Student portal", robots: { index: false, follow: false } };

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The password page must stay reachable with a temporary password, so each page enforces that itself.
  const student = await requireStudent({ allowTemporary: true });
  return (
    <PortalShell
      label={`Student portal · ${student.rollNo}`}
      name={student.name}
      links={[["/student", "My courses"], ["/student/assignments", "Assignments"], ["/student/labs", "Labs"], ["/student/password", "Password"]]}
      signOut={studentLogout}
    >
      {children}
    </PortalShell>
  );
}
