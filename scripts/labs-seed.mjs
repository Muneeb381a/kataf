// Adds the starter exercises, or refreshes them if the title already exists (student progress is kept).
// The first, simpler set is hidden, not deleted. Exercises you made yourself are never touched.
//   npm run labs:seed
import postgres from "postgres";
import { exercises, retired } from "./labs-data.mjs";

const url = process.env.DATABASE_URL || process.env.NEONDATABASE_URL;
if (!url) throw new Error("No database URL. Put DATABASE_URL in .env first.");
const sql = postgres(url, { max: 1, prepare: false });

try {
  const [admin] = await sql`select id from users where role = 'admin' and active order by id limit 1`;
  if (!admin) throw new Error("No admin user yet. Run npm run admin:create first.");
  let added = 0;
  let updated = 0;
  for (const [i, e] of exercises.entries()) {
    const v = {
      track: e.track, level: e.level ?? "easy", title: e.title, instructions: e.instructions, hint: e.hint ?? "", starter: e.starter ?? "", page: e.page ?? "",
      checks: sql.json(e.checks ?? []), setup_sql: e.setupSql ?? "", solution_sql: e.solutionSql ?? "", verify_sql: e.verifySql ?? "", position: i, active: true,
    };
    const found = await sql`update lab_exercises set ${sql(v)} where institute_id = 1 and title = ${e.title} returning id`;
    if (found.length) {
      updated += 1;
    } else {
      await sql`insert into lab_exercises ${sql({ ...v, institute_id: 1, created_by: admin.id })}`;
      added += 1;
    }
  }
  const hidden = await sql`update lab_exercises set active = false where institute_id = 1 and title in ${sql(retired)} and active returning id`;
  console.log(`${added} added, ${updated} refreshed, ${hidden.length} old exercise(s) hidden.`);
} finally {
  await sql.end();
}
