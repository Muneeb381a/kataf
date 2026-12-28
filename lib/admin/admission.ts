// What the admission form asks beyond name and phone. Plain data, shared by the form, the server and the student page.

export type AcademicRow = { level: string; board: string; year: string; marks: string };

export const academicLevels = ["Matric / O-Level", "Intermediate / A-Level", "Graduation or other"] as const;

export const experience = ["None", "Basic", "Good"] as const;
export const occupation = ["Student", "Job", "Business", "At home", "Other"] as const;
export const goals = ["A job", "Freelancing", "Own business", "New skills"] as const;
export const heardFrom = ["Facebook", "Instagram", "WhatsApp", "Friend / family", "Banner / flyer", "Website", "Walk-in"] as const;

export const documents = [
  ["photos", "2 passport size photographs"],
  ["cnic", "Copy of CNIC / B-Form"],
  ["guardianCnic", "Copy of father's / guardian's CNIC"],
  ["certificate", "Copy of last certificate"],
] as const;

/** Why a discount was given. Only suggestions: any reason can be typed. */
export const discountReasons = ["Sibling or family", "Early payment", "Scholarship", "Staff relative", "Special offer", "Poor family"] as const;

/** Form field names for the academic table and the document ticks. */
export const acad = (row: number, part: "board" | "year" | "marks") => `acad${row}_${part}`;
export const doc = (key: string) => `doc_${key}`;

const text = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Turns the flat form fields into database columns: the academic rows and the ticked papers
 * are folded into two columns, and a missing last qualification is taken from the highest row filled in.
 */
export function personColumns<T extends object>(data: T) {
  const d = data as Record<string, unknown>;
  const academic: AcademicRow[] = academicLevels
    .map((level, i) => ({ level, board: text(d[acad(i, "board")]), year: text(d[acad(i, "year")]), marks: text(d[acad(i, "marks")]) }))
    .filter((r) => r.board || r.year || r.marks);
  const papers = documents.map(([key]) => key).filter((key) => d[doc(key)]);
  const rest = Object.fromEntries(Object.entries(d).filter(([k]) => !/^(acad\d_|doc_)/.test(k)));
  return {
    ...rest,
    qualification: (rest.qualification as string | null) ?? academic.at(-1)?.level ?? null,
    academic: academic.length ? academic : null,
    documents: papers.length ? papers : null,
  } as unknown as Omit<T, `acad${number}_${string}` | `doc_${string}`> & { academic: AcademicRow[] | null; documents: string[] | null };
}
