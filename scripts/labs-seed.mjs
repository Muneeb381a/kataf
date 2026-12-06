// Adds the starter exercises. Safe to run again: an exercise whose title already exists is skipped.
//   npm run labs:seed
import postgres from "postgres";
import { exercises } from "./labs-data.mjs";

const url = process.env.DATABASE_URL || process.env.NEONDATABASE_URL;
if (!url) throw new Error("No database URL. Put DATABASE_URL in .env first.");
const sql = postgres(url, { max: 1, prepare: false });

try {
  const [admin] = await sql`select id from users where role = 'admin' and active order by id limit 1`;
  if (!admin) throw new Error("No admin user yet. Run npm run admin:create first.");
  let added = 0;
  for (const [i, e] of exercises.entries()) {
    const r = await sql`insert into lab_exercises (institute_id, track, title, instructions, starter, page, checks, setup_sql, solution_sql, verify_sql, position, created_by)
      select 1, ${e.track}, ${e.title}, ${e.instructions}, ${e.starter ?? ""}, ${e.page ?? ""}, ${sql.json(e.checks ?? [])}, ${e.setupSql ?? ""}, ${e.solutionSql ?? ""}, ${e.verifySql ?? ""}, ${i}, ${admin.id}
      where not exists (select 1 from lab_exercises where institute_id = 1 and title = ${e.title}) returning id`;
    added += r.length;
  }
  console.log(`${added} exercise(s) added, ${exercises.length - added} already there.`);
} finally {
  await sql.end();
}
