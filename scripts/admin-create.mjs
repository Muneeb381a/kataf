// Creates an admin, or resets the password of an existing user. Run it yourself in a terminal:
//   npm run admin:create
import { createInterface } from "node:readline";
import postgres from "postgres";
import { hashPassword } from "../lib/server/password.ts";

const url = process.env.DATABASE_URL || process.env.NEONDATABASE_URL;
if (!url) throw new Error("No database URL. Put DATABASE_URL in .env first.");

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let hidden = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => {
  if (!hidden || s.includes("\n")) write(s);
};
const ask = (q, secret = false) =>
  new Promise((resolve) => {
    hidden = false;
    rl.question(q, (a) => {
      hidden = false;
      resolve(a);
    });
    hidden = secret;
  });

const name = (await ask("Your name: ")).trim();
const username = (await ask("Username (for example: admin): ")).trim().toLowerCase();
const password = await ask("Password (10 characters or more, hidden while typing): ", true);
rl.close();

if (!name || !/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error("Name is required; username needs 3 to 30 letters, numbers, dot or dash.");
if (password.length < 10) throw new Error("Password must be at least 10 characters.");

const sql = postgres(url, { max: 1, prepare: false });
try {
  const [u] = await sql`insert into users (institute_id, name, username, password_hash, role)
    values (1, ${name}, ${username}, ${await hashPassword(password)}, 'admin')
    on conflict (username) do update set password_hash = excluded.password_hash, name = excluded.name, role = 'admin', active = true
    returning id`;
  await sql`delete from sessions where user_id = ${u.id}`;
  console.log(`\nAdmin "${username}" is ready. Sign in at /admin/login`);
} finally {
  await sql.end();
}
