import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Certificate } from "@/components/admin/Certificate";
import { PrintBar } from "@/components/admin/PrintSheet";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { asId } from "@/lib/admin/own";
import { certificateCss } from "@/lib/admin/print-css";

const longDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

type Props = { params: Promise<{ id: string }> };

async function certificateFor(raw: string) {
  const user = await requireUser();
  // "sample" shows the design without issuing anything.
  if (raw === "sample") return { name: "Student Name", course: "Web Development", issued: "1 January 2027", code: "AK-2027-SAMPLE", sample: true };
  const k = schema.certificates;
  const [c] = await db().select().from(k).where(and(eq(k.id, asId(raw)), eq(k.instituteId, user.instituteId)));
  // A revoked certificate must not be printed again.
  if (!c || c.revoked) notFound();
  return { name: c.studentName, course: c.course, issued: longDate(c.issuedOn), code: c.code, sample: false };
}

// The browser uses the page title as the file name in "Save as PDF".
export async function generateMetadata({ params }: Props) {
  const c = await certificateFor((await params).id);
  return { title: { absolute: `Certificate - ${c.name} - ${c.code}` } };
}

export default async function PrintCertificate({ params }: Props) {
  const shown = await certificateFor((await params).id);

  return (
    <>
      <style>{certificateCss}</style>
      <PrintBar />
      <p className="no-print pb-3 text-center text-[13px] text-muted">For a PDF, press the button and choose &quot;Save as PDF&quot;. Choose Landscape, margins None, and turn on Background graphics.</p>
      <main className="cert-sheet">
        <Certificate {...shown} />
      </main>
    </>
  );
}
