"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PortalNav({ links }: { links: [href: string, text: string][] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto">
      {links.map(([href, text], i) => {
        // The first link is the home page, which every other path starts with.
        const on = i === 0 ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`whitespace-nowrap rounded-t-xl px-4 py-2 text-[14.5px] font-semibold ${on ? "bg-[#f4f6f3] text-olive-deep" : "text-white/80 hover:bg-white/10"}`}>
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
