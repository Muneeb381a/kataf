// Adds the institute and its courses. Safe to run again: existing rows are left alone.
//   npm run db:migrate && npm run db:setup
import postgres from "postgres";
import { courses } from "../lib/courses.ts";
import { syllabus } from "./syllabus-data.mjs";
import { site } from "../lib/config.ts";
import { schedule } from "../lib/admin/fees.ts";

const url = process.env.DATABASE_URL || process.env.NEONDATABASE_URL;
if (!url) throw new Error("No database URL. Put DATABASE_URL in .env first.");
const sql = postgres(url, { max: 1, prepare: false });

try {
  await sql`insert into institutes (id, name) values (1, ${`${site.name} Computer Institute`}) on conflict (id) do nothing`;
  let added = 0;
  for (const c of courses) {
    const weeks = syllabus.find((s) => s.slug === c.slug)?.modules.reduce((n, m) => n + m.weeks, 0) ?? null;
    const r = await sql`insert into courses (institute_id, slug, name, track, weeks) values (1, ${c.slug}, ${c.name}, ${c.track}, ${weeks})
      on conflict (institute_id, slug) do nothing returning id`;
    added += r.length;
    await sql`update courses set track = ${c.track} where institute_id = 1 and slug = ${c.slug} and track <> ${c.track}`;
  }
  // Admissions made before fees existed get their fee schedule now.
  const missing = await sql`select id, institute_id, admitted_on::text as "admittedOn", admission_fee as "admissionFee", course_fee as "courseFee", discount, installments
    from enrollments e where not exists (select 1 from charges c where c.enrollment_id = e.id)`;
  for (const e of missing)
    for (const l of schedule(e))
      await sql`insert into charges (institute_id, enrollment_id, kind, label, amount, due_on) values (${e.institute_id}, ${e.id}, ${l.kind}, ${l.label}, ${l.amount}, ${l.dueOn})`;
  console.log(`Fee schedules added: ${missing.length}.`);
  console.log(`Institute ready. Courses added: ${added}.`);
} finally {
  await sql.end();
}
