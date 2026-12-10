import { card } from "./kit";
import { groupNames, kindOn, week, type Day, type Group } from "@/lib/timetable";

/** The institute's week at a glance: which group is in the classroom (theory) and which in the lab (practical). */
export function WeekPlan({ today }: { today?: Day }) {
  const groups: Group[] = ["beginner", "advanced"];
  return (
    <section className={`${card} mb-4 p-4`}>
      <h2 className="font-serif text-[20px]">Weekly plan</h2>
      <p className="mb-3 text-[13px] text-muted">Theory is in the classroom, practical is in the lab, so both groups run at the same time. Sunday off.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-separate border-spacing-1 text-center text-[13.5px]">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Group</span>
              </th>
              {week.map((d) => (
                <th key={d} scope="col" className={`rounded-lg py-1.5 font-semibold ${d === today ? "bg-olive text-white" : "text-muted"}`}>
                  {d}
                  {d === today && <span className="sr-only"> (today)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g}>
                <th scope="row" className="whitespace-nowrap pr-2 text-left font-semibold">{groupNames[g]}</th>
                {week.map((d) => {
                  const kind = kindOn(g, d);
                  return (
                    <td key={d} className={`rounded-lg px-1 py-2.5 font-semibold ${kind === "Theory" ? "bg-[#e3f1e4] text-olive-deep" : "bg-[#fdf0dc] text-[#8a4b00]"} ${d === today ? "ring-2 ring-olive" : ""}`}>
                      {kind}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
