import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Input } from "@/components/admin/ui";
import { AlKausarLogo } from "@/components/ui/Logo";
import type { FormState } from "@/lib/admin/util";

// What each door leads to, picked by the first word of the heading.
const inside: Record<string, string[]> = {
  Office: ["Admissions and inquiries", "Fees, receipts and day closing", "Certificates and reports"],
  Teacher: ["Mark attendance", "Update the syllabus", "Give assignments and marks"],
  Student: ["Your attendance and fee", "Send assignments, read feedback", "Your certificate"],
};

export function SignIn({
  heading,
  action,
  field,
  help,
}: {
  heading: string;
  action: (state: FormState, form: FormData) => Promise<FormState>;
  field: { label: string; name: string; type: string };
  help?: string;
}) {
  const who = heading.split(" ")[0];
  return (
    <main className="app-shell grid min-h-screen bg-[#f4f6f3] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* The cover of the register: bound spine, title plate and a red ribbon. */}
      <section className="relative overflow-hidden bg-[linear-gradient(140deg,#032a08,#065a10_60%,#0b7a1a)] px-6 py-6 pl-12 text-white lg:flex lg:flex-col lg:justify-center lg:px-14 lg:pl-20">
        <span className="absolute inset-y-0 left-0 w-6 bg-[#021c05] lg:w-9" aria-hidden="true" />
        <span className="absolute inset-y-0 left-3 w-[2px] bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,0.5)_0_10px,transparent_10px_22px)] lg:left-[18px]" aria-hidden="true" />
        <span className="absolute right-8 top-0 h-20 w-8 bg-brand-red [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)] lg:right-14 lg:h-32 lg:w-10" aria-hidden="true" />
        <svg className="pointer-events-none absolute -bottom-24 -right-24 h-[420px] w-[420px] text-white/10" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
          {[18, 28, 38, 48].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} strokeWidth="0.7" />
          ))}
        </svg>
        <div className="relative">
          <div className="inline-block rounded-full bg-white p-1.5 shadow-lg">
            <AlKausarLogo className="h-16 w-16 lg:h-28 lg:w-28" />
          </div>
          <p className="mt-3 font-serif text-[30px] leading-tight lg:mt-6 lg:text-[46px]">Al-Kausar</p>
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-white/70">Computer Institute · {who} register</p>
          <ul className="mt-8 hidden space-y-3 lg:block">
            {(inside[who] ?? []).map((line, i) => (
              <li key={line} className="flex items-center gap-3 border-b border-white/15 pb-3 text-[16px]">
                <span className="w-6 font-serif text-[20px] italic text-wheat">{i + 1}</span>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex flex-col items-center justify-center px-5 py-8">
        <div className="rise w-full max-w-[400px] overflow-hidden rounded-3xl border border-line bg-white shadow-[0_24px_60px_-30px_rgba(6,90,16,0.5)]">
          <div className="h-2 bg-[linear-gradient(90deg,#065a10_70%,#c40d10_70%)]" />
          <div className="p-6 md:p-8">
            <h1 className="text-[30px] leading-tight">{heading}</h1>
            <p className="mb-5 mt-1 text-[14px] text-muted">Enter your details to continue.</p>
            <ActionForm action={action} submit="Sign in" className="grid gap-4 [&_button]:w-full [&_button]:py-2.5 [&_input]:py-2.5">
              <Input {...field} required autoComplete="username" />
              <Input label="Password" name="password" type="password" required autoComplete="current-password" />
            </ActionForm>
            {help && <p className="mt-4 rounded-lg bg-paper px-3 py-2 text-[13.5px] text-muted">{help}</p>}
          </div>
        </div>
        <Link href="/" className="link-quiet mt-5 text-[14px] text-muted">← Back to the website</Link>
      </section>
    </main>
  );
}
