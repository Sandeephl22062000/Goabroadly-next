import "server-only";
import { z } from "zod";
import type { Prisma } from "@ga/db";
import { REQUEST_KINDS, STATUS_FILTERS, type RequestKind, type StatusFilter } from "./request-kinds";

// A request list's filters, read from the address (?status=&q=&from=&to=&page=), shared by the list and its reports.
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d => !Number.isNaN(Date.parse(d))).optional().catch(undefined);
export const requestQuery = z
  .object({
    status: z.enum(STATUS_FILTERS.map(([v]) => v) as [StatusFilter, ...StatusFilter[]]).catch("open").default("open"),
    q: z.string().trim().max(100).optional().catch(undefined),
    // received between these days (India time), both included
    from: day,
    to: day,
    page: z.coerce.number().int().min(1).catch(1).default(1),
  })
  .transform(f => ({ ...f, q: f.q || undefined, ...(f.from && f.to && f.from > f.to ? { from: f.to, to: f.from } : {}) }));
export type RequestQuery = z.infer<typeof requestQuery>;

/** The searchParams of a page, as plain strings (the first value of a repeated key). */
export const flatParams = (p: Record<string, string | string[] | undefined>) =>
  Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));

// India has one offset and no daylight saving, so a calendar day there starts at 00:00 +05:30
const indiaDayStart = (d: string) => new Date(`${d}T00:00:00+05:30`);
const nextDay = (d: Date) => new Date(d.getTime() + 864e5);

export function requestWhere(kind: RequestKind, f: RequestQuery): Prisma.InquiryWhereInput {
  const createdAt = {
    ...(f.from ? { gte: indiaDayStart(f.from) } : {}),
    ...(f.to ? { lt: nextDay(indiaDayStart(f.to)) } : {}),
  };
  return {
    type: REQUEST_KINDS[kind].type,
    ...(f.status === "open" ? { status: { not: "ARCHIVED" } } : f.status === "all" ? {} : { status: f.status }),
    ...(f.from || f.to ? { createdAt } : {}),
    ...(f.q ? {
      OR: [
        { name: { contains: f.q, mode: "insensitive" } }, { email: { contains: f.q, mode: "insensitive" } }, { phone: { contains: f.q } },
        // the reports' "Ref" (the end of the id, shown in capitals)
        ...(/^[a-z0-9]{6,}$/i.test(f.q) ? [{ id: { endsWith: f.q.toLowerCase() } }] : []),
      ],
    } : {}),
  };
}

/** The filters as a query string (no page), for the report links. */
export function filterQs(f: RequestQuery): string {
  const p = new URLSearchParams();
  if (f.status !== "open") p.set("status", f.status);
  if (f.q) p.set("q", f.q);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  return p.toString();
}
