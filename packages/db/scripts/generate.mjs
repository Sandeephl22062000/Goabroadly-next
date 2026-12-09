// Runs `prisma generate` only when the generated client is missing or out of date with prisma/schema.prisma.
// On Windows a running app (dev server, tests) locks the query engine, so an unneeded regenerate would fail with
// EPERM; skipping it lets lint, typecheck and build run while the apps are up. `--force` always regenerates.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(here, "..", "prisma", "schema.prisma");
const require = createRequire(import.meta.url);
const generated = path.join(path.dirname(require.resolve("@prisma/client/package.json")), "..", "..", ".prisma", "client", "schema.prisma");

// Prisma stores a reformatted copy of the schema with the client, so compare without the spacing
const read = p => (fs.existsSync(p) ? fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim() : null);
if (!process.argv.includes("--force") && read(generated) === read(schemaPath)) {
  console.log("Prisma client is up to date with schema.prisma (use --force to regenerate).");
} else {
  execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "generate"], { stdio: "inherit", cwd: path.join(here, "..") });
}
