import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PrintBar } from "@/components/admin/PrintSheet";
import { requireUser } from "@/lib/admin/auth";
import { db, schema } from "@/lib/admin/db";
import { asId } from "@/lib/admin/own";
import { certificateCss } from "@/lib/admin/print-css";
import { site, siteUrl } from "@/lib/config";

export default async function PrintCertificate({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const k = schema.certificates;
  const [c] = await db().select().from(k).where(and(eq(k.id, asId((await params).id)), eq(k.instituteId, user.instituteId)));
  // A revoked certificate must not be printed again.
  if (!c || c.revoked) notFound();
  const qr = await QRCode.toString(`${siteUrl}/verify/${c.code}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const issued = new Date(`${c.issuedOn}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <style>{certificateCss}</style>
      <PrintBar />
      <main className="sheet">
        <div className="frame">
          <div className="inner">
            {/* eslint-disable-next-line @next/next/no-img-element -- a plain image prints reliably */}
            <img className="logo" src="/logo/alkausar.png" alt="" />
            <h2>Al-Kausar Computer Institute</h2>
            <h1>Certificate of Completion</h1>
            <p>This is to certify that</p>
            <p className="name">{c.studentName}</p>
            <p>has successfully completed the course</p>
            <p className="course">{c.course}</p>
            <div className="foot">
              <div><p>{issued}</p><p className="sign">Date of issue</p></div>
              <div className="qr">
                <div dangerouslySetInnerHTML={{ __html: qr }} />
                <p className="code">{c.code}</p>
              </div>
              <div><p>&nbsp;</p><p className="sign">Director</p></div>
            </div>
            <p className="code">Verify at {site.domain}/verify</p>
          </div>
        </div>
      </main>
    </>
  );
}
