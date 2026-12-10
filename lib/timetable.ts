// The weekly plan of the institute, in one place. Change the days here and every screen follows.
// When one group has theory in the classroom, the other group has practical in the lab. Sunday is off.

export const week = ["Sat", "Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export type Day = (typeof week)[number];

/** "beginner" is the Basic group on screen. */
export type Group = "beginner" | "advanced";
export const groupNames: Record<Group, string> = { beginner: "Basic", advanced: "Advanced" };

export const theoryDays: Record<Group, readonly Day[]> = {
  beginner: ["Sat", "Mon", "Wed"],
  advanced: ["Tue", "Thu", "Fri"],
};

export type Kind = "Theory" | "Practical";
export const kindOn = (group: Group, day: Day): Kind => (theoryDays[group].includes(day) ? "Theory" : "Practical");

export const practicalDays = (group: Group) => week.filter((d) => kindOn(group, d) === "Practical");

export const planText = (group: Group) => `Theory ${theoryDays[group].join(", ")} · Practical ${practicalDays(group).join(", ")}`;

/** What a group does on a date (YYYY-MM-DD). null on Sunday. */
export function kindOnDate(group: Group, date: string): Kind | null {
  const name = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  return (week as readonly string[]).includes(name) ? kindOn(group, name as Day) : null;
}
