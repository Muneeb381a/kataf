import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { databaseUrl } from "./url";

let client: ReturnType<typeof drizzle<typeof schema>> | null = null;

/** Returns null when no database URL is set (local dev without a database). */
export function getDb() {
  const url = databaseUrl();
  if (!url) return null;
  if (!client) {
    // prepare:false keeps this compatible with pooled connections (Neon, Supabase, Vercel Postgres).
    client = drizzle(postgres(url, { max: 1, prepare: false }), { schema });
  }
  return client;
}

export { schema };
