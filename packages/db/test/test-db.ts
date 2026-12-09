// The test database: TEST_DATABASE_URL, or DATABASE_URL from packages/db/.env with the database name + "_test".
// Tests never touch the real data. resetTestDatabase() applies the migrations and the seed to it from scratch.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.join(here, "..");

function envFile(): Record<string, string> {
  try {
    return Object.fromEntries(
      fs.readFileSync(path.join(dbDir, ".env"), "utf8").split(/\r?\n/)
        .map(l => l.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/))
        .filter((m): m is RegExpMatchArray => !!m)
        .map(m => [m[1] ?? "", m[2] ?? ""]),
    );
  } catch {
    return {};
  }
}

export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const base = envFile().DATABASE_URL ?? process.env.DATABASE_URL;
  if (!base) throw new Error("Set TEST_DATABASE_URL, or DATABASE_URL in packages/db/.env");
  const url = new URL(base);
  url.pathname = `${url.pathname}_test`; // /goabroadly → /goabroadly_test
  return url.toString();
}

export const TEST_ADMIN = { email: "test-admin@example.com", password: "test-admin-password-1", name: "Test admin" };

/** Drops everything in the test database, applies every migration and runs the seed. */
export function resetTestDatabase(): void {
  const require = createRequire(import.meta.url);
  execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "reset", "--force", "--skip-generate"], {
    cwd: dbDir,
    stdio: "pipe",
    env: {
      ...process.env, DATABASE_URL: testDatabaseUrl(),
      SEED_ADMIN_EMAIL: TEST_ADMIN.email, SEED_ADMIN_PASSWORD: TEST_ADMIN.password, SEED_ADMIN_NAME: TEST_ADMIN.name,
    },
  });
}
