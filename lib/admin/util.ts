import { z } from "zod";
import { db, schema } from "./db";

export type FormState = { error?: string; ok?: string };

/** Today's date in Pakistan as YYYY-MM-DD. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

export const rupees = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

const blankToNull = (v: unknown) => (typeof v === "string" ? v.trim() || null : (v ?? null));
export const required = (label: string) => z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(200);
export const optional = z.preprocess(blankToNull, z.string().max(1000).nullable());
export const optionalDate = z.preprocess(blankToNull, z.iso.date("Enter a valid date").nullable());
export const amount = (label: string) =>
  z.preprocess(
    (v) => (v === "" || v == null ? 0 : Number(v)),
    z.number({ error: `${label} must be a number` }).int(`${label} must be a whole number`).min(0, `${label} cannot be negative`).max(10_000_000),
  );
export const optionalEmail = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() || null : null),
  z.email("Enter a valid email address").max(200).nullable(),
);
export const optionalLink = z.preprocess(
  (v) => (typeof v === "string" ? v.trim() || null : null),
  z.url({ protocol: /^https?$/, error: "The link must start with http:// or https://" }).max(500).nullable(),
);
export const id = z.coerce.number().int().positive();

export function parse<T extends z.ZodType>(shape: T, form: FormData): { data: z.infer<T>; error?: never } | { error: string; data?: never } {
  const r = shape.safeParse(Object.fromEntries(form));
  return r.success ? { data: r.data } : { error: r.error.issues[0].message };
}

export async function audit(user: { id: number; instituteId: number }, action: string, entity: string, entityId: number, details?: unknown) {
  await db().insert(schema.auditLog).values({ instituteId: user.instituteId, userId: user.id, action, entity, entityId, details });
}
