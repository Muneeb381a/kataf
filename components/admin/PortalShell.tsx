import { PortalNav } from "./PortalNav";

/** Header for students and teachers: who is signed in, then folder-like tabs. */
export function PortalShell({ label, name, links, signOut, children }: { label: string; name: string; links: [string, string][]; signOut: () => Promise<void>; children: React.ReactNode }) {
  return (
    <div className="app-shell min-h-screen bg-[#f4f6f3]">
      <header className="no-print bg-[linear-gradient(120deg,#032a08,#065a10_65%,#0b7a1a)] text-white">
        <div className="mx-auto max-w-[760px] px-4 pt-3">
          <div className="mb-3 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/alkausar-mark.png" alt="" className="h-11 w-11" />
            <p className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-serif text-[19px]">{name}</span>
              <span className="block text-[12px] text-white/70">{label}</span>
            </p>
            <form action={signOut}>
              <button className="rounded-full border border-white/35 px-3.5 py-1.5 text-[13px] font-semibold hover:bg-white/10">Sign out</button>
            </form>
          </div>
          <PortalNav links={links} />
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-4 py-5">{children}</main>
    </div>
  );
}
