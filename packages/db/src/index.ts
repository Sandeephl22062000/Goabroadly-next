// @ga/db: the one PrismaClient both apps use. Import it only from server code (data layers, route handlers,
// server actions); each app adds its own `server-only` guard around it.
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { gaPrisma?: PrismaClient };

/**
 * DATABASE_URL as Prisma should use it. A pooled Neon address (the "-pooler" host that Vercel's Neon integration
 * puts in DATABASE_URL) runs PgBouncer in transaction mode, so Prisma is told to skip prepared statements there.
 */
export function databaseUrl(url = process.env.DATABASE_URL): string | undefined {
  if (!url || !/-pooler\./.test(url) || /[?&]pgbouncer=/.test(url)) return url;
  return url + (url.includes("?") ? "&" : "?") + "pgbouncer=true";
}

// one client per process (Next.js dev reloads modules, which would otherwise open a new pool each time)
export const prisma: PrismaClient =
  globalForPrisma.gaPrisma ??
  new PrismaClient({ datasourceUrl: databaseUrl(), log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.gaPrisma = prisma;

export * from "@prisma/client";
