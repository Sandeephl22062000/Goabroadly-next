import "server-only";
import { z } from "zod";
import type { Prisma } from "@ga/db";

// The inbox filters, read from the address (?type=&status=&q=&page=), shared by the list and the CSV export.
export const inboxQuery = z.object({
  type: z.enum(["CONTACT", "CONSULTATION"]).optional().catch(undefined),
  // "open" (the default) means everything that isn't archived
  status: z.enum(["open", "NEW", "READ", "ARCHIVED", "all"]).catch("open").default("open"),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1).default(1),
});
export type InboxQuery = z.infer<typeof inboxQuery>;

export function inboxWhere(f: InboxQuery): Prisma.InquiryWhereInput {
  return {
    ...(f.type ? { type: f.type } : {}),
    ...(f.status === "open" ? { status: { not: "ARCHIVED" } } : f.status === "all" ? {} : { status: f.status }),
    ...(f.q ? { OR: [{ name: { contains: f.q, mode: "insensitive" } }, { email: { contains: f.q, mode: "insensitive" } }, { phone: { contains: f.q } }] } : {}),
  };
}
