import { Great_Vibes } from "next/font/google";
import QRCode from "qrcode";
import { site, siteUrl } from "@/lib/config";

const script = Great_Vibes({ subsets: ["latin"], weight: "400" });

const GREEN = "#065a10";
const RED = "#a30d10";
const GOLD = "#b58b2a";
const INK = "#17231a";

/** The QR as one SVG path, so it prints razor sharp. Scanning it opens the verification page for this ID. */
function qrPath(text: string, x: number, y: number, size: number) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const cell = size / modules.size;
  let d = "";
  for (let r = 0; r < modules.size; r++)
    for (let c = 0; c < modules.size; c++)
      if (modules.get(r, c)) d += `M${(x + c * cell).toFixed(3)} ${(y + r * cell).toFixed(3)}h${cell.toFixed(3)}v${cell.toFixed(3)}h-${cell.toFixed(3)}z`;
  return d;
}

/** A fine engraved rosette, the kind used on printed documents. */
function Rosette({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={GOLD} strokeWidth="0.18">
      {Array.from({ length: 18 }, (_, i) => (
        <ellipse key={i} rx={r} ry={r * 0.36} transform={`rotate(${i * 10})`} />
      ))}
      <circle r={r + 1} strokeWidth="0.4" />
    </g>
  );
}

/** Long names and course titles are squeezed to fit instead of running over the border. */
const fit = (text: string, limit: number, width: number) => (text.length > limit ? { textLength: width, lengthAdjust: "spacingAndGlyphs" as const } : {});

/** A4 landscape certificate, drawn in millimetres. */
export function Certificate({ name, course, issued, code, sample = false }: { name: string; course: string; issued: string; code: string; sample?: boolean }) {
  const C = 170; // centre of the writing area, right of the ribbon
  return (
    <svg viewBox="0 0 297 210" className="cert" role="img" aria-label={`Certificate of completion for ${name}, ${course}`} fontFamily="var(--font-fraunces), Georgia, serif" fill={INK}>
      <rect width="297" height="210" fill="#fffdf7" />

      {/* frame */}
      <rect x="6" y="6" width="285" height="198" fill="none" stroke={GREEN} strokeWidth="3" />
      <rect x="9.6" y="9.6" width="277.8" height="190.8" fill="none" stroke={GOLD} strokeWidth="0.9" />
      <rect x="11.8" y="11.8" width="273.4" height="186.4" fill="none" stroke={GOLD} strokeWidth="0.25" />
      <Rosette x={279} y={18} r={10} />
      <Rosette x={279} y={192} r={10} />

      {/* watermark */}
      <image href="/logo/alkausar.png" x={C - 55} y="52" width="110" height="110" opacity="0.045" />

      {/* ribbon with seal */}
      <path d="M22 6h30v176l-15-11-15 11z" fill={GREEN} />
      <path d="M25 6v169M49 6v169" stroke={GOLD} strokeWidth="0.5" fill="none" />
      <g transform="translate(37 132)">
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} d="M0 -21.5l1.9 4h-3.8z" fill={GOLD} transform={`rotate(${i * 10})`} />
        ))}
        <circle r="18.5" fill={GOLD} />
        <circle r="16" fill="#fffdf7" />
        <circle r="14.6" fill="none" stroke={RED} strokeWidth="0.6" />
        <image href="/logo/alkausar-mark.png" x="-11" y="-11" width="22" height="22" />
      </g>

      {/* institute */}
      <image href="/logo/alkausar.png" x={C - 12} y="14" width="24" height="24" />
      <text x={C} y="46" textAnchor="middle" fontSize="7.4" fontWeight="600" letterSpacing="0.9" fill={GREEN}>
        AL-KAUSAR COMPUTER INSTITUTE
      </text>

      <text x={C} y="68" textAnchor="middle" fontSize="19" letterSpacing="3.2">
        CERTIFICATE
      </text>
      <path d={`M${C - 68} 76H${C - 41}M${C + 41} 76H${C + 68}`} stroke={GOLD} strokeWidth="0.5" />
      <text x={C} y="78" textAnchor="middle" fontSize="5.4" letterSpacing="1.6" fill={GOLD} fontWeight="600">
        OF COMPLETION
      </text>

      <text x={C} y="94" textAnchor="middle" fontSize="4.6" fontStyle="italic" fill="#55655a">
        This certificate is proudly presented to
      </text>
      <text x={C} y="114" textAnchor="middle" fontSize="19" fill={RED} className={script.className} style={{ fontFamily: script.style.fontFamily }} {...fit(name, 26, 190)}>
        {name}
      </text>
      <path d={`M${C - 78} 120H${C - 4}M${C + 4} 120H${C + 78}`} stroke={INK} strokeWidth="0.35" />
      <path d={`M${C} 117.6l2.4 2.4-2.4 2.4-2.4-2.4z`} fill={GOLD} />

      <text x={C} y="132" textAnchor="middle" fontSize="4.6" fontStyle="italic" fill="#55655a">
        for successfully completing the course
      </text>
      <text x={C} y="145" textAnchor="middle" fontSize="10" fontWeight="600" fill={GREEN} {...fit(course, 36, 200)}>
        {course}
      </text>

      {/* date and signatures */}
      <g textAnchor="middle" fontSize="4">
        <text x="87" y="171" fontSize="4.8">{issued}</text>
        <path d="M65 174h44M120 174h44M175 174h44" stroke={INK} strokeWidth="0.35" />
        <text x="87" y="180" fill="#55655a" letterSpacing="0.5">DATE OF ISSUE</text>
        <text x="142" y="180" fill="#55655a" letterSpacing="0.5">INSTRUCTOR</text>
        <text x="197" y="180" fill="#55655a" letterSpacing="0.5">DIRECTOR</text>
      </g>

      {/* QR */}
      <rect x="229" y="148" width="34" height="34" rx="1.5" fill="#fff" stroke={GOLD} strokeWidth="0.6" />
      <path d={qrPath(`${siteUrl}/verify/${code}`, 232, 151, 28)} fill="#000" shapeRendering="crispEdges" />
      <text x="246" y="186.5" textAnchor="middle" fontSize="3.4" fontWeight="600" letterSpacing="0.5" fill={GREEN}>
        SCAN TO VERIFY
      </text>

      <text x={C - 12} y="193.5" textAnchor="middle" fontSize="3.4" fill="#55655a" fontFamily="var(--font-jetbrains), monospace">
        Certificate ID {code} · Verify at {site.domain}/verify
      </text>

      {sample && (
        <text x={C} y="125" textAnchor="middle" fontSize="52" letterSpacing="8" fill={RED} opacity="0.16" transform={`rotate(-18 ${C} 110)`} fontWeight="700">
          SAMPLE
        </text>
      )}
    </svg>
  );
}
