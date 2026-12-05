import { Avatar, Chip, card, pill, waNumber, type Tone } from "./kit";

const toneOf: Record<string, Tone> = { active: "green", completed: "amber", frozen: "grey", dropped: "red" };

export function StudentHeader({ s }: { s: { name: string; rollNo: string; fatherName: string; phone: string; whatsapp: string | null; status: string } }) {
  return (
    <header className={`${card} mb-5 overflow-hidden`}>
      <div className="h-3 bg-[linear-gradient(90deg,#065a10_70%,#c40d10_70%)]" />
      <div className="flex flex-wrap items-center gap-4 p-4 md:p-5">
        <Avatar name={s.name} big />
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] leading-tight">{s.name}</h1>
          <p className="text-[14px] text-muted"><span className="font-mono">{s.rollNo}</span> · son / daughter of {s.fatherName}</p>
          <p className="mt-1"><Chip tone={toneOf[s.status] ?? "grey"}>{s.status}</Chip></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`tel:${s.phone}`} className={pill}>Call {s.phone}</a>
          <a href={`https://wa.me/${waNumber(s.whatsapp || s.phone)}`} target="_blank" rel="noreferrer" className={pill}>WhatsApp</a>
          <a href="#details" className={pill}>Edit details</a>
        </div>
      </div>
    </header>
  );
}
