import { marks } from "@/lib/admin/attendance";
import { Avatar } from "./kit";

// Each choice keeps its own colour when picked, so a finished register can be read at a glance.
const picked: Record<string, string> = {
  present: "peer-checked:border-[#15803d] peer-checked:bg-[#15803d]",
  absent: "peer-checked:border-brand-red peer-checked:bg-brand-red",
  late: "peer-checked:border-[#b45f04] peer-checked:bg-[#b45f04]",
  leave: "peer-checked:border-[#5d695d] peer-checked:bg-[#5d695d]",
};

export function MarkRow({ id, name, rollNo, percent, value }: { id: number; name: string; rollNo: string; percent: number | null; value: string }) {
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-line py-2.5">
      <legend className="sr-only">{name}</legend>
      <span className="flex min-w-0 items-center gap-3">
        <Avatar name={name} />
        <span className="min-w-0 text-[15px]">
          <b className="block truncate">{name}</b>
          <small className="block text-muted">{rollNo}{percent != null && ` · ${percent}%`}</small>
        </span>
      </span>
      <span className="flex gap-1.5">
        {marks.map(([v, text]) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={`s_${id}`} value={v} defaultChecked={value === v} className="peer sr-only" />
            <span className={`block min-w-11 rounded-full border border-line bg-white px-3 py-2 text-center text-[14px] font-semibold peer-checked:text-white peer-focus-visible:outline-2 ${picked[v] ?? ""}`}>{text}</span>
          </label>
        ))}
      </span>
    </fieldset>
  );
}
