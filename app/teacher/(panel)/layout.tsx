import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { logout } from "@/app/admin/login/actions";
import { PortalShell } from "@/components/admin/PortalShell";
import { requireMember } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Classes", robots: { index: false, follow: false } };

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireMember();
  // Office staff marking attendance keep their own menu.
  if (user.role !== "teacher") return <AdminShell user={user}>{children}</AdminShell>;
  return (
    <PortalShell label="Teacher" name={user.name} links={[["/teacher", "My batches"]]} signOut={logout}>
      {children}
    </PortalShell>
  );
}
