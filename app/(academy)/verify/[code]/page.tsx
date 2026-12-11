import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { lookupCertificate, normalizeCode } from "@/lib/certificates";
import { ipOf, limited } from "@/lib/server/rateLimit";
import { whatsappLink } from "@/lib/config";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";
import { VerifyForm } from "@/components/sections/VerifyForm";
import { AlKausarMark } from "@/components/ui/Logo";

export const metadata: Metadata = {
  title: "Certificate check",
  robots: { index: false, follow: false },
};

const fmt = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function VerifyResult({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(raw);

  // Codes are random, but we still limit guessing.
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const tooMany = limited("verify", ip, 30);
  const result = tooMany ? ({ status: "limited" } as const) : await lookupCertificate(code);

  return (
    <section className="pb-20 pt-14 md:pb-32 md:pt-24">
      <div className="wrap">
        <Link href="/verify" className="label link-quiet text-olive">
          ← Check another
        </Link>
        <div className="mt-8">
          <SectionLabel>Certificate check</SectionLabel>
        </div>

        {/* Built for the phone that has just scanned the QR code: the answer fills the first screen. */}
        {result.status === "valid" && (
          <article className="mx-auto max-w-[560px] overflow-hidden rounded-2xl border-2 border-[#065a10] bg-white text-center shadow-[0_24px_60px_-30px_rgba(6,90,16,0.55)]">
            <div className="bg-[#065a10] px-6 pb-6 pt-7 text-white">
              <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-[#065a10] ring-8 ring-white/20" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              <h1 className="mt-4 font-serif text-[34px] leading-tight">Verified</h1>
              <p className="mt-1 text-[15px] text-white/85">This certificate is genuine.</p>
            </div>
            <div className="px-6 py-6">
              <p className="label text-muted">Awarded to</p>
              <p className="mt-1 break-words font-serif text-[34px] leading-tight">{result.name}</p>
              <p className="label mt-5 text-muted">For completing</p>
              <p className="mt-1 break-words font-serif text-[24px] leading-tight text-[#065a10]">{result.course}</p>
              <dl className="mt-6 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
                <div>
                  <dt className="label text-muted">Issued on</dt>
                  <dd className="mt-1 text-[17px]">{fmt(result.issuedOn)}</dd>
                </div>
                <div>
                  <dt className="label text-muted">Certificate ID</dt>
                  <dd className="mt-1 font-mono text-[16px] tracking-[0.04em]">{result.code}</dd>
                </div>
              </dl>
            </div>
            <div className="flex items-center justify-center gap-3 border-t border-line bg-[#f4f8f3] px-6 py-4">
              <AlKausarMark className="h-12 w-12 shrink-0" />
              <p className="text-left text-[14px] leading-snug">
                <b className="block">Al-Kausar Computer Institute</b>
                Checked just now against our records
              </p>
            </div>
          </article>
        )}

        {result.status === "revoked" && (
          <div className="max-w-[640px]">
            <h1 className="display !text-[44px] md:!text-[72px]">This certificate is no longer valid.</h1>
            <p className="mt-6 text-muted">
              The ID <span className="font-mono">{code}</span> exists, but Al-Kausar Computer Institute has withdrawn it. If you think this
              is a mistake, contact us.
            </p>
            <div className="mt-8">
              <Button href={whatsappLink(`Hi Al-Kausar, about certificate ${code}.`)} external>
                Contact Al-Kausar
              </Button>
            </div>
          </div>
        )}

        {(result.status === "not-found" || result.status === "limited") && (
          <div className="max-w-[640px]">
            <h1 className="display !text-[44px] md:!text-[72px]">
              {result.status === "limited" ? "Too many checks." : "We could not find that ID."}
            </h1>
            <p className="mt-6 text-muted">
              {result.status === "limited"
                ? "Please wait a few minutes and try again."
                : <>No certificate matches <span className="font-mono">{code}</span>. Check for a mistyped letter (the ID uses no 0, O, 1 or I), or ask the person to share the certificate again.</>}
            </p>
            <div className="mt-8 max-w-[520px]">
              <VerifyForm initial={result.status === "not-found" ? code : ""} />
            </div>
          </div>
        )}

        {result.status === "unavailable" && (
          <div className="max-w-[640px]">
            <h1 className="display !text-[44px] md:!text-[72px]">Check unavailable right now.</h1>
            <p className="mt-6 text-muted">We could not reach the certificate records. Please try again shortly, or contact us.</p>
            <div className="mt-8">
              <Button href={whatsappLink(`Hi Al-Kausar, please verify certificate ${code}.`)} external>
                Ask on WhatsApp
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
