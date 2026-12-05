import { AdminShell } from "@/components/admin/AdminShell";
import { requireUser } from "@/lib/admin/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell user={await requireUser()}>{children}</AdminShell>;
}
