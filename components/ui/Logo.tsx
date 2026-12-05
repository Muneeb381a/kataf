/** The round Al-Kausar badge. It carries its own white disc, so it works on light and dark backgrounds. */
export function AlKausarMark({ className = "h-12 w-12" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo/alkausar-mark.png" alt="" width={320} height={320} className={className} aria-hidden="true" />
  );
}

/** The badge at display size. */
export function AlKausarLogo({ className = "h-28 w-28", alt = "Al-Kausar Computer Institute" }: { className?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo/alkausar.png" alt={alt} width={800} height={800} className={className} />
  );
}

function Lockup({ sub, light = false, className = "" }: { sub: string; light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <AlKausarMark className="h-[52px] w-[52px] shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={`font-serif text-[23px] font-medium tracking-[-0.02em] ${light ? "text-paper" : "text-[#065a10]"}`}>Al-Kausar</span>
        <span className={`label mt-1 text-[10px] ${light ? "text-paper/70" : "text-muted"}`}>{sub}</span>
      </span>
    </span>
  );
}

/** Site header and footer lockup. Pass `light` on dark backgrounds. */
export function Wordmark({ className, light }: { className?: string; light?: boolean }) {
  return <Lockup sub="Computer Institute" className={className} light={light} />;
}

/** Academy header lockup. */
export function AcademyWordmark({ className }: { className?: string }) {
  return <Lockup sub="Computer Institute · Academy" className={className} />;
}
