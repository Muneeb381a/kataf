// Pure attendance arithmetic. No imports, so it can be tested on its own.

export type Mark = "present" | "absent" | "late" | "leave";
export const marks: [Mark, string][] = [["present", "P"], ["absent", "A"], ["late", "Late"], ["leave", "Leave"]];

/**
 * `inOrder` is one student's marks, oldest first.
 * Late counts as attended. An approved leave counts neither for nor against.
 */
export function summarise(inOrder: Mark[]) {
  const count = (m: Mark) => inOrder.filter((x) => x === m).length;
  const attended = count("present") + count("late");
  const counted = attended + count("absent");
  let streak = 0;
  for (let i = inOrder.length - 1; i >= 0 && inOrder[i] === "absent"; i--) streak++;
  return {
    present: count("present"),
    late: count("late"),
    absent: count("absent"),
    leave: count("leave"),
    percent: counted ? Math.floor((attended * 100) / counted) : null,
    /** Absences in a row, ending with the latest class. */
    streak,
  };
}
