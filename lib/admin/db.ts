import { getDb, schema } from "@/lib/db";

/** The admin area cannot work without a database, unlike the public forms. */
export function db() {
  const d = getDb();
  if (!d) throw new Error("No database URL set. Add DATABASE_URL to .env");
  return d;
}

export { schema };
