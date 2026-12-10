/**
 * Class batches. Men and women study in separate batches with their own timings.
 * TODO: replace these draft slots with the real timings.
 */
/** Days are the same for every slot; see lib/timetable.ts for theory and practical days. */
export type Slot = { id: string; name: string; time: string };

export const batches: Record<"men" | "women", { label: string; blurb: string; slots: Slot[] }> = {
  men: {
    label: "Men's batches",
    blurb: "Classes for men, in their own batches.",
    slots: [
      { id: "m-morning", name: "Morning", time: "9:00 am – 11:00 am" },
      { id: "m-afternoon", name: "Afternoon", time: "2:00 pm – 4:00 pm" },
      { id: "m-evening", name: "Evening", time: "6:00 pm – 8:00 pm" },
    ],
  },
  women: {
    label: "Women's batches",
    blurb: "Classes for women, in their own batches.",
    slots: [
      { id: "w-morning", name: "Morning", time: "11:00 am – 1:00 pm" },
      { id: "w-afternoon", name: "Afternoon", time: "2:00 pm – 4:00 pm" },
      { id: "w-late", name: "Late afternoon", time: "4:00 pm – 6:00 pm" },
    ],
  },
};

export const batchOptions = ["Men's batch", "Women's batch"] as const;
export const slotOptions = ["Morning", "Afternoon", "Evening", "No preference"] as const;
