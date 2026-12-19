"use server";
// Server actions for the Enquiries and Consultation bookings lists. Requests don't appear on the public site, so
// nothing there needs refreshing.
import { z } from "zod";
import { mutate, type ActionResult } from "@/lib/actions";
import { countOf, REQUEST_KINDS, type RequestKind } from "@/lib/request-kinds";

const kind = z.enum(Object.keys(REQUEST_KINDS) as [RequestKind, ...RequestKind[]]);
const statusSchema = z.object({ kind, ids: z.array(z.string().min(1)).min(1).max(200), status: z.enum(["NEW", "READ", "ARCHIVED"]) });
const LABEL = { NEW: "marked unread", READ: "marked read", ARCHIVED: "archived" } as const;

export async function setInquiryStatus(input: z.input<typeof statusSchema>): Promise<ActionResult> {
  return mutate({
    schema: statusSchema, input, tags: [],
    run: async ({ kind: k, ids, status }, { tx }) => {
      const { count } = await tx.inquiry.updateMany({
        where: { id: { in: ids }, type: REQUEST_KINDS[k].type },
        data: { status, readAt: status === "NEW" ? null : new Date() },
      });
      const what = `${countOf(k, count)} ${LABEL[status]}`;
      return { data: null, message: what.charAt(0).toUpperCase() + what.slice(1), audit: { action: "update", entityType: "Inquiry", entityId: ids.length === 1 ? ids[0] : null, summary: what } };
    },
  });
}

/** Opening a new request marks it read (not audited one by one: it happens on every first view). */
export async function markOpened(input: { id: string }): Promise<ActionResult> {
  return mutate({
    schema: z.object({ id: z.string().min(1) }), input, tags: [],
    run: async ({ id }, { tx }) => {
      await tx.inquiry.updateMany({ where: { id, status: "NEW" }, data: { status: "READ", readAt: new Date() } });
      return { data: null, message: "Marked read", audit: [] };
    },
  });
}

/** Deletes a request for good (super admins only), e.g. when someone asks for their data to be removed. */
export async function deleteInquiry(input: { id: string }): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: z.object({ id: z.string().min(1) }), input, tags: [],
    run: async ({ id }, { tx }) => {
      const i = await tx.inquiry.delete({ where: { id }, select: { type: true, createdAt: true } });
      const what = i.type === "CONTACT" ? "an enquiry" : "a consultation booking";
      return { data: null, message: "Deleted", audit: { action: "delete", entityType: "Inquiry", entityId: id, summary: `Deleted ${what} from ${i.createdAt.toISOString().slice(0, 10)}` } };
    },
  });
}
