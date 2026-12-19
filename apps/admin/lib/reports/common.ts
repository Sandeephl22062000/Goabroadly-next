import "server-only";
import type { Inquiry } from "@ga/db";
import { countOf, REQUEST_KINDS, STATUS_FILTERS, STATUS_LABEL, type RequestKind, type RequestStatus } from "../request-kinds";
import type { RequestQuery } from "../requests";

// What every report format shares: the rows, the report's details, India-time formatting and the summary counts.

export const REPORT_FORMATS = {
  xlsx: { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", label: "Excel" },
  pdf: { type: "application/pdf", label: "PDF" },
  csv: { type: "text/csv; charset=utf-8", label: "CSV" },
} as const;
export type ReportFormat = keyof typeof REPORT_FORMATS;

export const reportSelect = {
  id: true, createdAt: true, status: true, name: true, email: true, phone: true, country: true, service: true, message: true,
  preferredDate: true, preferredTime: true, notes: true, sourcePage: true,
} as const;
export type ReportRow = Pick<Inquiry, keyof typeof reportSelect>;

/** The filters in words, as [label, value] pairs. */
export type ReportFilters = { status: string; search: string | null; period: string | null };
export type Report = { kind: RequestKind; rows: ReportRow[]; filters: ReportFilters; by: string; at: Date; contact: { phone: string; email: string } };
// a finished file (a copy in its own ArrayBuffer, as a Response body wants)
export type Bytes = Uint8Array<ArrayBuffer>;

// the website's palette (apps/web/app/globals.css) and the tints the reports use with it
export const BRAND = {
  night: "#050B1F", navy: "#0B1736", navy2: "#13265A", blue: "#2F6BFF", orange: "#FF8A3D", orangeInk: "#B44A08", glow: "#6EE7F9",
  glowInk: "#05596C", ink: "#0B1736", muted: "#5B6478", faint: "#8A94AE", line: "#E3E8F4", panel: "#F4F7FF", panelEdge: "#DCE4F7", zebra: "#F7F9FE",
} as const;
export const STATUS_STYLE: Record<RequestStatus, { ink: string; tint: string }> = {
  NEW: { ink: BRAND.orangeInk, tint: "#FFEBDD" },
  READ: { ink: "#1F4FD1", tint: "#E5EDFF" },
  ARCHIVED: { ink: BRAND.muted, tint: "#EEF0F5" },
};
/** The PDF footer's contact line, with the phone and email set in the admin (Contact details). */
export const contactLine = (c: { phone: string; email: string }) => `GoAbroadly  ·  www.goabroadly.in  ·  ${c.email}  ·  ${c.phone}`;

// ── India time (one offset, no daylight saving) ──

const IST_MS = 330 * 60_000;
const inIndia = { timeZone: "Asia/Kolkata" } as const;
const DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", ...inIndia });
const WEEKDAY = new Intl.DateTimeFormat("en-IN", { weekday: "short", ...inIndia });
const TIME = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, ...inIndia });
// calendar days (preferred dates) are stored at 00:00 UTC
const CAL_WEEKDAY = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" });
const CAL_DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "19 Dec 2026" */
export const indiaDay = (d: Date) => DAY.format(d);
/** "Sat" */
export const indiaWeekday = (d: Date) => WEEKDAY.format(d);
/** "4:48 pm" */
export const indiaTime = (d: Date) => TIME.format(d).replace(/\s?(am|pm)$/i, (_, m: string) => ` ${m.toLowerCase()}`);
/** "19 Dec 2026, 4:48 pm" */
export const indiaMoment = (d: Date) => `${indiaDay(d)}, ${indiaTime(d)}`;
/** "Tue, 12 Jan 2027" for a stored calendar day */
export const calendarDay = (d: Date) => `${CAL_WEEKDAY.format(d)}, ${CAL_DATE.format(d)}`;
const pad = (n: number) => String(n).padStart(2, "0");
/** The India wall-clock parts, for files: ["2026-12-19", "16:48"] */
export function indiaStampParts(d: Date): [string, string] {
  const t = new Date(d.getTime() + IST_MS);
  return [`${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`, `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`];
}
/** The India day of a moment as 00:00 UTC (so day comparisons and Excel dates line up). */
export const indiaDayAsUtc = (d: Date) => new Date(`${indiaStampParts(d)[0]}T00:00:00Z`);
/** Minutes after midnight, India time. */
export function indiaMinutes(d: Date): number {
  const t = new Date(d.getTime() + IST_MS);
  return t.getUTCHours() * 60 + t.getUTCMinutes();
}

// ── per-row details ──

/** A short reference for a request: the end of its id, as the admin's search also accepts. */
export const refOf = (r: { id: string }) => r.id.slice(-8).toUpperCase();
const SOURCES: Record<string, string> = { "/": "Home page", "/contact": "Contact page", "/free-assessment": "Free Assessment page" };
export const sourceLabel = (p: string) => SOURCES[p] ?? p;
export const statusLabel = (s: RequestStatus) => STATUS_LABEL[s];
/** Whether a booking's preferred day is today or later in India, at the time of the report. */
export const isUpcoming = (r: ReportRow, at: Date) => !!r.preferredDate && r.preferredDate.getTime() >= indiaDayAsUtc(at).getTime();

// ── the report's details ──

export function describeFilters(f: RequestQuery): ReportFilters {
  const day = (d: string) => indiaDay(new Date(`${d}T12:00:00+05:30`));
  return {
    status: STATUS_FILTERS.find(([v]) => v === f.status)?.[1] ?? f.status,
    search: f.q ? `"${f.q}"` : null,
    period: f.from && f.to ? `${day(f.from)} – ${day(f.to)}` : f.from ? `From ${day(f.from)}` : f.to ? `Up to ${day(f.to)}` : null,
  };
}

/** The dates the report covers: the date filter if there was one, else the first and last request in it. */
export function periodOf({ rows, filters }: Pick<Report, "rows" | "filters">): string {
  if (filters.period) return filters.period;
  if (rows.length === 0) return "All dates";
  const times = rows.map(r => r.createdAt.getTime());
  const first = indiaDay(new Date(Math.min(...times))), last = indiaDay(new Date(Math.max(...times)));
  return first === last ? first : `${first} – ${last}`;
}

export const reportTitle = (kind: RequestKind) => `${REQUEST_KINDS[kind].title} report`;
/** goabroadly-enquiries-2026-12-19.xlsx (the day in India) */
export const reportFileName = (kind: RequestKind, format: ReportFormat, at: Date) =>
  `goabroadly-${REQUEST_KINDS[kind].file}-${indiaStampParts(at)[0]}.${format}`;

// ── summary counts ──

export type Tally = { label: string; count: number }[];
function tally(rows: ReportRow[], get: (r: ReportRow) => string | null): Tally {
  const m = new Map<string, number>();
  for (const r of rows) { const k = get(r) || "Not given"; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export type Summary = {
  total: string;
  figures: { label: string; value: number; tone: "navy" | "orange" | "blue" | "grey" | "glow"; note?: string }[];
  groups: { title: string; tally: Tally }[];
};

export function summarize({ kind, rows, at }: Report): Summary {
  const by = (s: RequestStatus) => rows.filter(r => r.status === s).length;
  const weekAgo = at.getTime() - 7 * 864e5;
  const extra = kind === "enquiries"
    ? { label: "Last 7 days", value: rows.filter(r => r.createdAt.getTime() >= weekAgo).length, tone: "glow" as const, note: "received" }
    : { label: "Upcoming", value: rows.filter(r => isUpcoming(r, at)).length, tone: "glow" as const, note: "slots from today" };
  return {
    total: countOf(kind, rows.length),
    figures: [
      { label: kind === "enquiries" ? "Total enquiries" : "Total bookings", value: rows.length, tone: "navy" },
      { label: "New", value: by("NEW"), tone: "orange", note: "not opened yet" },
      { label: "Read", value: by("READ"), tone: "blue" },
      { label: "Archived", value: by("ARCHIVED"), tone: "grey" },
      extra,
    ],
    groups: kind === "enquiries"
      ? [{ title: "By country", tally: tally(rows, r => r.country) }, { title: "By service", tally: tally(rows, r => r.service) }]
      : [{ title: "By preferred time", tally: tally(rows, r => r.preferredTime) }, { title: "Booked from", tally: tally(rows, r => sourceLabel(r.sourcePage)) }],
  };
}
