import fs from "node:fs";
import path from "node:path";

// the seed admin's login, read from packages/db/.env unless E2E_ADMIN_* is set
function dbEnv(): Record<string, string> {
  try {
    const text = fs.readFileSync(path.join(__dirname, "..", "packages", "db", ".env"), "utf8");
    return Object.fromEntries(text.split(/\r?\n/).map(l => l.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/)).filter((m): m is RegExpMatchArray => !!m).map(m => [m[1] ?? "", m[2] ?? ""]));
  } catch {
    return {};
  }
}
const seed = dbEnv();

export const WEB = process.env.E2E_WEB_URL ?? "http://localhost:3000";
export const ADMIN = process.env.E2E_ADMIN_URL ?? "http://localhost:3001";
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? seed.SEED_ADMIN_EMAIL ?? "";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? seed.SEED_ADMIN_PASSWORD ?? "";
