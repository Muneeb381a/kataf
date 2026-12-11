import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Certificate } from "@/components/admin/Certificate";
import { PrintBar } from "@/components/admin/PrintSheet";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { asId } from "@/lib/admin/own";
import { certificateCss } from "@/lib/admin/print-css";

const longDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function PrintCertificate({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const raw = (await params).id;
  // "sample" shows the design without issuing anything.
  let shown = { name: "Student Name", course: "Web Development", issued: "1 January 2027", code: "AK-2027-SAMPLE", sample: true };
  if (raw !== "sample") {
    const k = schema.certificates;
    const [c] = await db().select().from(k).where(and(eq(k.id, asId(raw)), eq(k.instituteId, user.instituteId)));
    // A revoked certificate must not be printed again.
    if (!c || c.revoked) notFound();
    shown = { name: c.studentName, course: c.course, issued: longDate(c.issuedOn), code: c.code, sample: false };
  }

  return (
    <>
      <style>{certificateCss}</style>
      <PrintBar />
      <p className="no-print pb-3 text-center text-[13px] text-muted">In the print window choose Landscape, margins None, and turn on Background graphics.</p>
      <main className="cert-sheet">
        <Certificate {...shown} />
      </main>
    </>
  );
}
