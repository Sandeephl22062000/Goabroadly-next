// Fixed reference data and small helpers shared by the site, the admin and the seed (safe in client and server code).

export const REGIONS = ["EUROPE", "AMERICAS", "APAC", "MIDEAST"] as const;
export type RegionKey = (typeof REGIONS)[number];
export const REGION_LABEL: Record<RegionKey, string> = {
  EUROPE: "Europe",
  AMERICAS: "North America",
  APAC: "Asia-Pacific",
  MIDEAST: "Middle East",
};
// the lowercase keys the site's markup has always used (data-tags, header dropdown)
export const REGION_SLUG: Record<RegionKey, string> = { EUROPE: "europe", AMERICAS: "americas", APAC: "apac", MIDEAST: "mideast" };

// the four stages /services is grouped by, in order
export const SERVICE_STAGES = [
  { key: "PLAN", name: "Plan", sub: "Choose the right path" },
  { key: "APPLY", name: "Apply", sub: "Build a strong application" },
  { key: "VISA", name: "Visa", sub: "Get approved" },
  { key: "LAND", name: "Land", sub: "Settle in with confidence" },
] as const;
export type ServiceStageKey = (typeof SERVICE_STAGES)[number]["key"];

export const FAQ_SCOPE_LABEL = { HOME: "Home page", SERVICE: "Service", COUNTRY: "Country", GUIDE: "Study guide" } as const;

// ── the public forms' choices (the contact form, and the consultation forms on / and /free-assessment) ──
export const CONTACT_COUNTRY_OPTIONS = ["United Kingdom", "United States", "Canada", "Australia", "Germany", "Ireland", "New Zealand", "Netherlands"] as const;
export const SERVICE_OPTIONS = ["Study Abroad Counseling", "University Application", "Visa Assistance", "Scholarship Guidance", "Test Preparation", "Work & Immigration"] as const;
// Bots fill every field; people never see this one. Any value means the post is dropped (quietly, with a 201).
export const HONEYPOT_FIELD = "company";
export const CONSULTATION_TIMES = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"] as const;

// ── cache tags: the web app caches reads under these, and the admin asks it to refresh them after each change ──
export const CACHE_TAGS = {
  services: "services",
  countries: "countries",
  guides: "guides",
  blog: "blog",
  faqs: "faqs",
} as const;
export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
export const ALL_CACHE_TAGS: readonly CacheTag[] = Object.values(CACHE_TAGS);
export const isCacheTag = (v: unknown): v is CacheTag => typeof v === "string" && (ALL_CACHE_TAGS as readonly string[]).includes(v);

// ── helpers ──

/** "Study in the UK!" → "study-in-the-uk" */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

const POST_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** A post's date as the site shows it: "Nov 12, 2026" (dates are calendar days stored at 00:00 UTC). */
export const formatPostDate = (d: Date): string => POST_DATE.format(d);

/** "Nov 12, 2026" → that day at 00:00 UTC */
export function parsePostDate(label: string): Date {
  const d = new Date(`${label} 00:00:00 UTC`);
  if (Number.isNaN(d.getTime())) throw new Error(`Not a date: ${label}`);
  return d;
}

/** YYYY-MM-DD → that day at 00:00 UTC, and back */
export const dayToDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
export const dateToDay = (d: Date): string => d.toISOString().slice(0, 10);

/** Reading time at about 200 words a minute, at least one (the rule the blog has always used). */
export function readingMinutes(parts: readonly string[]): number {
  return Math.max(1, Math.round(parts.join(" ").split(/\s+/).length / 200));
}

/** "Visa Guide" → "visa-guide" (the blog's topic filter keys) */
export const catKey = (cat: string): string => cat.toLowerCase().replace(/\s+/g, "-");
