// Fixed-window rate limiting kept in Postgres, so every app process shares the same counters.
// One atomic upsert per hit: a window that has run out starts again at 1. Prisma stores DateTime columns as UTC
// timestamps without a zone, so the SQL compares against the current UTC time (not the server's local time).
import { prisma } from "./index";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSeconds: number };

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const windowSec = Math.ceil(windowMs / 1000);
  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, (now() AT TIME ZONE 'utc') + make_interval(secs => ${windowSec}::double precision))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" <= (now() AT TIME ZONE 'utc') THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= (now() AT TIME ZONE 'utc')
                       THEN (now() AT TIME ZONE 'utc') + make_interval(secs => ${windowSec}::double precision)
                       ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  const row = rows[0];
  if (!row) return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  const count = Number(row.count);
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)),
  };
}

/** Clears a key (e.g. after a successful sign-in). */
export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

/** Deletes expired counters; cheap enough to call now and then. */
export async function pruneRateLimits(): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
}

/** True when a key has used up its limit in the current window (without counting this check as a hit). */
export async function isRateLimited(key: string, limit: number): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    SELECT "count" FROM "RateLimit" WHERE "key" = ${key} AND "resetAt" > (now() AT TIME ZONE 'utc')`;
  return Number(rows[0]?.count ?? 0) >= limit;
}
