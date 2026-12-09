import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/index";
import { isRateLimited, pruneRateLimits, rateLimit, resetRateLimit } from "../src/rate-limit";

afterAll(() => prisma.$disconnect());

describe("rateLimit", () => {
  it("allows the limit, then refuses until the window ends", async () => {
    const key = `test:${Date.now()}`;
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await rateLimit(key, 3, 60_000));
    expect(results.map(r => r.ok)).toEqual([true, true, true, false]);
    expect(results.map(r => r.remaining)).toEqual([2, 1, 0, 0]);
    // counted in UTC: the retry time is about the window, not off by the server's time zone
    expect(results[3]?.retryAfterSeconds).toBeGreaterThan(50);
    expect(results[3]?.retryAfterSeconds).toBeLessThanOrEqual(61);
    expect(await isRateLimited(key, 3)).toBe(true);
    await resetRateLimit(key);
    expect(await isRateLimited(key, 3)).toBe(false);
  });

  it("starts a new window once the old one has run out", async () => {
    const key = `test-window:${Date.now()}`;
    expect((await rateLimit(key, 1, 1000)).ok).toBe(true);
    expect((await rateLimit(key, 1, 1000)).ok).toBe(false);
    await new Promise(r => setTimeout(r, 1300));
    expect((await rateLimit(key, 1, 1000)).ok).toBe(true);
    await pruneRateLimits();
    await resetRateLimit(key);
  });

  it("only peeks when checking", async () => {
    const key = `test-peek:${Date.now()}`;
    for (let i = 0; i < 5; i++) expect(await isRateLimited(key, 1)).toBe(false);
    await resetRateLimit(key);
  });
});
