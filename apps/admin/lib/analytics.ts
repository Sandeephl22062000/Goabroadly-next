import "server-only";
import { z } from "zod";
import { Prisma } from "@ga/db";
import { DEVICE_TYPES, type DeviceTypeKey } from "@ga/shared/analytics";
import { prisma } from "./db";

// The Analytics screen's numbers, from the PageView table (filled by the site's /api/track). Days and hours are India
// time. A visitor is one person on one day (the visitor code changes daily), so over several days the "visitors" figure
// adds up each day's visitors.

export const RANGES = {
  today: { label: "Today", compare: "yesterday at this time" },
  yesterday: { label: "Yesterday", compare: "the day before" },
  "7d": { label: "Last 7 days", compare: "the 7 days before" },
  "30d": { label: "Last 30 days", compare: "the 30 days before" },
  "90d": { label: "Last 90 days", compare: "the 90 days before" },
} as const;
export type RangeKey = keyof typeof RANGES;
export const rangeParam = z.enum(Object.keys(RANGES) as [RangeKey, ...RangeKey[]]).catch("today");

const DAY_MS = 864e5, IST_MS = 330 * 60_000;
/** 00:00 India time of the day containing `t`, as a UTC instant. */
const indiaMidnight = (t: number) => { const local = t + IST_MS; return local - (local % DAY_MS) - IST_MS; };

export type Window = { from: Date; to: Date; prevFrom: Date; prevTo: Date; unit: "hour" | "day"; days: number };
export function rangeWindow(range: RangeKey, now = new Date()): Window {
  const t = now.getTime(), today = indiaMidnight(t);
  if (range === "today") return { from: new Date(today), to: now, prevFrom: new Date(today - DAY_MS), prevTo: new Date(t - DAY_MS), unit: "hour", days: 1 };
  if (range === "yesterday") return { from: new Date(today - DAY_MS), to: new Date(today), prevFrom: new Date(today - 2 * DAY_MS), prevTo: new Date(today - DAY_MS), unit: "hour", days: 1 };
  const days = Number(range.replace("d", "")), from = today - (days - 1) * DAY_MS;
  return { from: new Date(from), to: now, prevFrom: new Date(from - days * DAY_MS), prevTo: new Date(from), unit: "day", days };
}

export type Bucket = { key: string; label: string; long: string; visitors: number | null; views: number | null };
export type Ranked = { label: string; visitors: number; views: number }[];
export type AnalyticsData = {
  range: RangeKey;
  totals: { visitors: number; views: number };
  previous: { visitors: number; views: number };
  live: number;
  trend: Bucket[];
  devices: { device: DeviceTypeKey; visitors: number; views: number }[];
  pages: Ranked; sources: Ranked; browsers: Ranked; systems: Ranked; countries: Ranked;
  since: Date | null;
};

// "createdAt" holds UTC wall-clock times; both sides are pinned to UTC so the database session's time zone never matters
const LOCAL = Prisma.sql`("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata')`;
const utc = (d: Date) => Prisma.sql`(${d.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
const within = (from: Date, to: Date) => Prisma.sql`"createdAt" >= ${utc(from)} AND "createdAt" < ${utc(to)}`;
type Count = { visitors: number; views: number };

async function totals(from: Date, to: Date): Promise<Count> {
  const [r] = await prisma.$queryRaw<Count[]>`SELECT count(DISTINCT visitor)::int AS visitors, count(*)::int AS views FROM "PageView" WHERE ${within(from, to)}`;
  return r ?? { visitors: 0, views: 0 };
}

// the columns a top list may group by (never taken from the request)
const TOP_COLUMNS = { path: Prisma.raw('"path"'), browser: Prisma.raw('"browser"'), os: Prisma.raw('"os"'), country: Prisma.raw('"country"') } as const;
async function top(column: keyof typeof TOP_COLUMNS, from: Date, to: Date, limit = 8): Promise<Ranked> {
  const col = TOP_COLUMNS[column];
  return prisma.$queryRaw<Ranked>`
    SELECT ${col} AS label, count(DISTINCT visitor)::int AS visitors, count(*)::int AS views
    FROM "PageView" WHERE ${within(from, to)} AND ${col} IS NOT NULL
    GROUP BY ${col} ORDER BY visitors DESC, views DESC, label ASC LIMIT ${limit}`;
}

/** Where visitors came from: each visitor counted once, by the source of their first visit in the range. */
async function sources(from: Date, to: Date, limit = 8): Promise<Ranked> {
  return prisma.$queryRaw<Ranked>`
    SELECT source AS label, count(*)::int AS visitors, sum(views)::int AS views FROM (
      SELECT DISTINCT ON (visitor) visitor, source, count(*) OVER (PARTITION BY visitor) AS views
      FROM "PageView" WHERE ${within(from, to)} AND source IS NOT NULL ORDER BY visitor, "createdAt"
    ) firsts GROUP BY source ORDER BY visitors DESC, label ASC LIMIT ${limit}`;
}

const HOUR_LABEL = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
const DAY_SHORT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const DAY_LONG = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

async function trend(w: Window, now: Date): Promise<Bucket[]> {
  const unit = Prisma.raw(`'${w.unit}'`);
  const rows = await prisma.$queryRaw<{ b: Date; visitors: number; views: number }[]>`
    SELECT date_trunc(${unit}, ${LOCAL}) AS b, count(DISTINCT visitor)::int AS visitors, count(*)::int AS views
    FROM "PageView" WHERE ${within(w.from, w.to)} GROUP BY b ORDER BY b`;
  // the bucket keys are India wall-clock times (returned as if UTC)
  const found = new Map(rows.map(r => [r.b.toISOString().slice(0, w.unit === "hour" ? 13 : 10), r]));
  const nowLocal = new Date(now.getTime() + IST_MS), out: Bucket[] = [];
  if (w.unit === "hour") {
    const day = new Date(w.from.getTime() + IST_MS).toISOString().slice(0, 10);
    for (let h = 0; h < 24; h++) {
      const key = `${day}T${String(h).padStart(2, "0")}`, r = found.get(key);
      // hours still to come today have no value (not zero)
      const future = new Date(`${key}:00:00Z`).getTime() > nowLocal.getTime();
      out.push({ key, label: HOUR_LABEL(h), long: `${HOUR_LABEL(h)} – ${HOUR_LABEL((h + 1) % 24)}`, visitors: future ? null : r?.visitors ?? 0, views: future ? null : r?.views ?? 0 });
    }
  } else {
    for (let i = 0; i < w.days; i++) {
      const d = new Date(w.from.getTime() + IST_MS + i * DAY_MS), key = d.toISOString().slice(0, 10), r = found.get(key);
      const dayUtc = new Date(`${key}T00:00:00Z`);
      out.push({ key, label: DAY_SHORT.format(dayUtc), long: DAY_LONG.format(dayUtc), visitors: r?.visitors ?? 0, views: r?.views ?? 0 });
    }
  }
  return out;
}

export async function analytics(range: RangeKey, now = new Date()): Promise<AnalyticsData> {
  const w = rangeWindow(range, now);
  const [current, previous, liveRow, points, deviceRows, pages, src, browsers, systems, countries, first] = await Promise.all([
    totals(w.from, w.to),
    totals(w.prevFrom, w.prevTo),
    prisma.$queryRaw<{ n: number }[]>`SELECT count(DISTINCT visitor)::int AS n FROM "PageView" WHERE "createdAt" >= ${utc(new Date(now.getTime() - 5 * 60_000))}`,
    trend(w, now),
    prisma.$queryRaw<{ device: DeviceTypeKey; visitors: number; views: number }[]>`
      SELECT device, count(DISTINCT visitor)::int AS visitors, count(*)::int AS views FROM "PageView" WHERE ${within(w.from, w.to)} GROUP BY device`,
    top("path", w.from, w.to),
    sources(w.from, w.to),
    top("browser", w.from, w.to, 6),
    top("os", w.from, w.to, 6),
    top("country", w.from, w.to, 6),
    prisma.pageView.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  return {
    range, totals: current, previous, live: liveRow[0]?.n ?? 0, trend: points,
    // every device, in the fixed order (its colour follows the device, never its rank)
    devices: DEVICE_TYPES.map(device => deviceRows.find(r => r.device === device) ?? { device, visitors: 0, views: 0 }),
    pages, sources: src, browsers, systems, countries, since: first?.createdAt ?? null,
  };
}
