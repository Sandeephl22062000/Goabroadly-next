// /api/track against the test database: what a page view stores, and what it drops.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@ga/db";
import { POST } from "@/app/api/track/route";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function track(body: object, { ua = IPHONE, ip = "203.0.113.7", origin = "http://localhost:3000", headers = {} as Record<string, string> } = {}) {
  return POST(new Request("http://localhost:3000/api/track", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost:3000", origin, "user-agent": ua, "x-forwarded-for": ip, ...headers },
    body: JSON.stringify(body),
  }));
}

beforeEach(() => prisma.pageView.deleteMany());
afterAll(async () => { await prisma.pageView.deleteMany(); await prisma.$disconnect(); });

describe("/api/track", () => {
  it("stores a view: page, device, browser, system and, on the first page, where the visit came from", async () => {
    expect((await track({ path: "/services?utm_medium=x#visa", entry: true, referrer: "https://www.google.co.in/" }, { headers: { "cf-ipcountry": "in" } })).status).toBe(204);
    expect((await track({ path: "/contact", entry: false, referrer: "" })).status).toBe(204);
    const views = await prisma.pageView.findMany({ orderBy: { createdAt: "asc" } });
    expect(views.map(v => [v.path, v.device, v.browser, v.os, v.source, v.country])).toEqual([
      ["/services", "MOBILE", "Safari", "iOS", "Google", "IN"],
      ["/contact", "MOBILE", "Safari", "iOS", null, null],
    ]);
    // the same person on the same day: one visitor code, and no IP kept anywhere
    expect(views[0]?.visitor).toBe(views[1]?.visitor);
    expect(JSON.stringify(views)).not.toContain("203.0.113.7");
  });
  it("tells visitors and devices apart", async () => {
    await track({ path: "/", entry: true }, { ua: WINDOWS, ip: "198.51.100.1" });
    await track({ path: "/", entry: true }, { ua: IPHONE, ip: "198.51.100.2" });
    const views = await prisma.pageView.findMany();
    expect(new Set(views.map(v => v.visitor)).size).toBe(2);
    expect(views.map(v => v.device).sort()).toEqual(["DESKTOP", "MOBILE"]);
    expect(views.every(v => v.source === "Direct")).toBe(true);
  });
  it("drops bots, prefetches and pages that aren't pages, and refuses other sites", async () => {
    expect((await track({ path: "/" }, { ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" })).status).toBe(204);
    expect((await track({ path: "/" }, { headers: { "sec-purpose": "prefetch" } })).status).toBe(204);
    expect((await track({ path: "/api/contact" })).status).toBe(204);
    expect((await track({ path: "/" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await track({ nope: true })).status).toBe(400);
    expect(await prisma.pageView.count()).toBe(0);
  });
});
