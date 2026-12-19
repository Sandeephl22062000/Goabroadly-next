import { createHash } from "node:crypto";
import { z } from "zod";
import { cleanPath, isBot, readUserAgent, visitSource } from "@ga/shared/analytics";
import { todayInIndia } from "@ga/shared/forms";
import { prisma } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { clientIp, isSameOrigin, readJson } from "@/lib/server/request";

// One page view, sent by components/Analytics.tsx. Stores the page, the device, browser and system, where the visit
// came from (on its first page) and a visitor code that changes daily: a hash of the salt, the day in India, the IP and
// the browser, so no cookie is needed and no IP is kept. Bots, prefetches and floods are dropped quietly; analytics
// never makes a page fail, so every outcome but a malformed request answers 204.

const body = z.object({
  path: z.string().min(1).max(500),
  referrer: z.string().max(1000).optional().default(""),
  utm: z.string().max(100).nullish(),
  touch: z.number().int().min(0).max(32).optional().default(0),
  // the first view after the page was loaded (later ones are navigations within the site)
  entry: z.boolean().optional().default(false),
});

// at most 60 views a minute per visitor, per server process (enough for anyone reading; stops a script inflating counts)
const LIMIT = 60, WINDOW_MS = 60_000;
const recent = new Map<string, { n: number; reset: number }>();
function allowed(key: string, now: number): boolean {
  if (recent.size > 10_000) for (const [k, v] of recent) if (v.reset < now) recent.delete(k);
  const r = recent.get(key);
  if (!r || r.reset < now) { recent.set(key, { n: 1, reset: now + WINDOW_MS }); return true; }
  return ++r.n <= LIMIT;
}

// views older than about 13 months are deleted now and then (on roughly one view in 500)
const KEEP_DAYS = 400;

const noContent = () => new Response(null, { status: 204 });

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua) || /prefetch|prerender/i.test(req.headers.get("sec-purpose") ?? req.headers.get("purpose") ?? "")) return noContent();
  const parsed = body.safeParse(await readJson(req, 4096));
  if (!parsed.success) return new Response(null, { status: 400 });
  const d = parsed.data, path = cleanPath(d.path);
  if (path.startsWith("/api/") || path.startsWith("/_next/")) return noContent();

  const visitor = createHash("sha256").update(`${env().IP_HASH_SALT}:${todayInIndia()}:${clientIp(req.headers)}:${ua}`).digest("hex").slice(0, 32);
  const now = Date.now();
  if (!allowed(visitor, now)) return noContent();

  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const country = (req.headers.get("cf-ipcountry") ?? req.headers.get("x-vercel-ip-country") ?? "").toUpperCase();
  try {
    await prisma.pageView.create({
      data: {
        path, visitor, ...readUserAgent(ua, d.touch),
        source: d.entry ? visitSource(d.referrer, d.utm ?? null, host) : null,
        country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
      },
    });
    if (Math.random() < 1 / 500) await prisma.pageView.deleteMany({ where: { createdAt: { lt: new Date(now - KEEP_DAYS * 864e5) } } });
  } catch (err) {
    console.error("[analytics] could not save a page view:", err);
  }
  return noContent();
}
