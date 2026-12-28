import type { AcademicRow } from "@/lib/admin/admission";
import { academicLevels, acad, doc, documents, experience, goals, heardFrom, occupation } from "@/lib/admin/admission";

/** A tick box as on the printed form. A radio when one answer is wanted, a checkbox when several. */
export function Tick({ type = "radio", children, className = "", ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-[14.5px] ${className}`}>
      <input type={type} className="peer sr-only" {...p} />
      <span
        aria-hidden="true"
        className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] border-2 border-olive bg-white text-[12px] font-bold leading-none text-transparent peer-checked:bg-olive peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-olive"
      >
        ✓
      </span>
      {children}
    </label>
  );
}

const cell = "border border-line p-0";
const field = "w-full px-2.5 py-2 text-[14.5px]";

export function AcademicTable({ v }: { v?: unknown }) {
  const rows = (Array.isArray(v) ? v : []) as AcademicRow[];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-[14px]">
        <thead>
          <tr className="bg-[#eef7ef] text-left text-[11.5px] uppercase tracking-[0.05em] text-olive">
            <th className="border border-line px-2.5 py-1.5">Qualification</th>
            <th className="border border-line px-2.5 py-1.5">Board / institute</th>
            <th className="w-28 border border-line px-2.5 py-1.5">Year</th>
            <th className="w-36 border border-line px-2.5 py-1.5">Marks / grade</th>
          </tr>
        </thead>
        <tbody>
          {academicLevels.map((level, i) => {
            const row = rows.find((r) => r.level === level);
            return (
              <tr key={level}>
                <td className="border border-line px-2.5 py-2 font-medium">{level}</td>
                {(["board", "year", "marks"] as const).map((part) => (
                  <td key={part} className={cell}>
                    <input name={acad(i, part)} defaultValue={row?.[part] ?? ""} aria-label={`${level}, ${part}`} className={field} />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Choice({ label, name, options, value }: { label: string; name: string; options: readonly string[]; value?: string | null }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-muted">{label}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options.map((o) => (
          <Tick key={o} name={name} value={o} defaultChecked={value === o}>
            {o}
          </Tick>
        ))}
      </div>
    </fieldset>
  );
}

export function AboutFields({ v = {} }: { v?: { experience?: string | null; occupation?: string | null; goal?: string | null; heardFrom?: string | null } }) {
  return (
    <div className="col-span-full grid gap-4 md:grid-cols-2">
      <Choice label="Computer experience" name="experience" options={experience} value={v.experience} />
      <Choice label="Currently" name="occupation" options={occupation} value={v.occupation} />
      <Choice label="Goal after the course" name="goal" options={goals} value={v.goal} />
      <Choice label="How did you hear about us?" name="heardFrom" options={heardFrom} value={v.heardFrom} />
    </div>
  );
}

export function PaperTicks({ v }: { v?: unknown }) {
  const had = Array.isArray(v) ? (v as string[]) : [];
  return (
    <div className="col-span-full flex flex-wrap gap-x-6 gap-y-2">
      {documents.map(([key, label]) => (
        <Tick key={key} type="checkbox" name={doc(key)} defaultChecked={had.includes(key)}>
          {label}
        </Tick>
      ))}
    </div>
  );
}
