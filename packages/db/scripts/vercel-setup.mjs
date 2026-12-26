// Runs during the site's Vercel build, before `next build` (apps/web/vercel.json): applies the database migrations
// and, on an EMPTY database only (no admin users yet), loads the starting content and the first admin from
// prisma/seed.ts, using SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD. It never resets anything, and once the database has
// users it never seeds again, so edits made in the admin are kept on every later deployment.
// Off Vercel it does nothing unless run with --force (e.g. to try it against a scratch database).
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.VERCEL && !process.argv.includes("--force")) {
  console.log("vercel-setup: not running on Vercel, nothing to do (use --force to run it anyway).");
  process.exit(0);
}
// migrations want a direct connection, not the pooler; Vercel's Neon integration provides both
const direct = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL;
if (!direct) {
  console.error("vercel-setup: DATABASE_URL is not set. Connect the Neon database to this Vercel project (Storage tab), then redeploy.");
  process.exit(1);
}
const require = createRequire(import.meta.url);
const cwd = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const run = (bin, args) => execFileSync(process.execPath, [require.resolve(bin), ...args], { stdio: "inherit", cwd, env: { ...process.env, DATABASE_URL: direct } });

console.log("vercel-setup: applying migrations");
run("prisma/build/index.js", ["migrate", "deploy"]);

const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient({ datasourceUrl: direct });
const users = await prisma.user.count().finally(() => prisma.$disconnect());
if (users > 0) {
  console.log(`vercel-setup: the database already has ${users} admin user(s); the starting content is not loaded again.`);
} else {
  if (!process.env.SEED_ADMIN_EMAIL || !process.env.SEED_ADMIN_PASSWORD) {
    console.error("vercel-setup: the database is empty. Add SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ characters) to this project's environment variables, then redeploy.");
    process.exit(1);
  }
  console.log("vercel-setup: empty database, loading the starting content and the first admin");
  run("tsx/cli", ["prisma/seed.ts"]);
}
