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
    <aside className="no-print bg-[#06240b] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[236px] lg:shrink-0 lg:flex-col">
      <div className="flex items-center gap-3 px-4 py-3 lg:py-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo/alkausar-mark.png" alt="" className="h-10 w-10" />
        <p className="leading-tight">
          <span className="block font-serif text-[19px]">Al-Kausar</span>
          <span className="block text-[12px] text-white/60">Institute office</span>
        </p>
        <button
          type="button"
          onClick={() => setOpenOn(open ? null : path)}
          aria-expanded={open}
          className="ml-auto rounded border border-white/25 px-3 py-1.5 text-[14px] lg:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div className={`${open ? "block" : "hidden"} lg:flex lg:min-h-0 lg:flex-1 lg:flex-col`}>
        <nav className="px-3 pb-3 lg:flex-1 lg:overflow-y-auto">
          {groups.map((g) => (
            <div key={g.title} className="mt-3 first:mt-0">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">{g.title}</p>
              {g.links.map(([href, text, icon]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpenOn(null)}
                  aria-current={active(href) ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md px-2 py-1.5 text-[14.5px] ${active(href) ? "bg-white font-semibold text-[#06240b]" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={icons[icon]} />
                  </svg>
                  {text}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/15 px-5 py-3">{children}</div>
      </div>
    </aside>
  );
}
