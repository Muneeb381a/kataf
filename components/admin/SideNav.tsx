"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

// 24x24 line icons, drawn here so the panel needs no icon library.
const icons: Record<string, string> = {
  home: "M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  inbox: "M4 5h16v14H4zM4 14h5l1.5 2h3L15 14h5",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3.2 2.7 3.5 5.5",
  check: "M4 5h16v15H4zM4 9.500h16M8 3v4M16 3v4M8.500 14.500l2.500 2.500 4.500-4.500",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  award: "M12 14a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11ZM8.500 13 7 21l5-2.500L17 21l-1.500-8",
  layers: "M12 3 21 8l-9 5-9-5zM3 13l9 5 9-5M3 17.500l9 5 9-5",
  book: "M5 4h13v16H6.500A1.500 1.500 0 0 1 5 18.500zM5 17h13M9 8h5",
  cash: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 9v.01M18 15v.01",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  wallet: "M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1zM4 7l11-3v3M16 13h.01",
  chart: "M4 20h16M7 17v-6M12 17V5M17 17v-9",
  code: "M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14",
  key: "M8 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 11h9M18 11v4M21 11v3",
};

export type NavGroup = { title: string; links: [href: string, text: string, icon: string][] };

export function SideNav({ groups, children }: { groups: NavGroup[]; children: React.ReactNode }) {
  const path = usePathname();
  // Remembers the page it was opened on, so following a link closes the menu by itself.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  // Results pages belong to certificates.
  const current = path.startsWith("/admin/results") ? "/admin/certificates" : path;
  const active = (href: string) => (href === "/admin" ? current === href : current === href || current.startsWith(`${href}/`));

  return (
    <aside className="register no-print relative lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[248px] lg:shrink-0 lg:flex-col lg:self-start">
      <div className="flex shrink-0 items-center gap-3 py-3 pl-9 pr-4 lg:py-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo/alkausar-mark.png" alt="" className="h-12 w-12 drop-shadow-sm" />
        <p className="leading-none">
          <span className="block font-serif text-[22px] font-medium text-[#065a10]">Al-Kausar</span>
          <span className="mt-1.5 inline-block rounded-full bg-brand-red px-2 py-[3px] text-[10px] font-semibold uppercase tracking-[0.1em] text-white">Office register</span>
        </p>
        <button
          type="button"
          onClick={() => setOpenOn(open ? null : path)}
          aria-expanded={open}
          className="ml-auto rounded-md border border-olive px-3 py-1.5 text-[14px] font-medium text-olive lg:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div className={`${open ? "block" : "hidden"} lg:flex lg:min-h-0 lg:flex-1 lg:flex-col`}>
        <nav className="pb-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
          {groups.map((g) => (
            <div key={g.title} className="mt-4 first:mt-1 [@media(max-height:820px)]:mt-2">
              <p className="flex items-center gap-2 pb-1 pl-9 pr-4 font-serif text-[13px] italic text-brand-red">
                {g.title}
                <span className="h-px flex-1 bg-brand-red/25" />
              </p>
              {g.links.map(([href, text, icon]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpenOn(null)}
                  aria-current={active(href) ? "page" : undefined}
                  className={`group relative flex h-9 shrink-0 items-center [@media(max-height:820px)]:h-8 gap-3 pl-9 text-[14.5px] ${active(href) ? "ribbon font-semibold text-white" : "text-ink/80 hover:text-olive"}`}
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 transition-transform group-hover:-rotate-6 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={icons[icon]} />
                  </svg>
                  <span className={active(href) ? "" : "bg-[linear-gradient(var(--color-brand-green),var(--color-brand-green))] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] group-hover:bg-[length:100%_2px]"}>{text}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="ml-4 shrink-0 border-t border-line bg-white py-3 pl-4 pr-3">{children}</div>
      </div>
    </aside>
  );
}
