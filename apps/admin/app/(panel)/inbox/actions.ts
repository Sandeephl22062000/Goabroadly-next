"use server";
// Server actions for the inbox. Requests don't appear on the public site, so nothing there needs refreshing.
import { z } from "zod";
import { mutate, type ActionResult } from "@/lib/actions";

const statusSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(200), status: z.enum(["NEW", "READ", "ARCHIVED"]) });
const LABEL = { NEW: "marked unread", READ: "marked read", ARCHIVED: "archived" } as const;

export async function setInquiryStatus(input: z.input<typeof statusSchema>): Promise<ActionResult> {
  return mutate({
    schema: statusSchema, input, tags: [],
    run: async ({ ids, status }, { tx }) => {
      const { count } = await tx.inquiry.updateMany({ where: { id: { in: ids } }, data: { status, readAt: status === "NEW" ? null : new Date() } });
      return {
        data: null, message: `${count} request${count === 1 ? "" : "s"} ${LABEL[status]}`,
        audit: { action: "update", entityType: "Inquiry", entityId: ids.length === 1 ? ids[0] : null, summary: `${count} inquir${count === 1 ? "y" : "ies"} ${LABEL[status]}` },
      };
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
      return { data: null, message: "Request deleted", audit: { action: "delete", entityType: "Inquiry", entityId: id, summary: `Deleted a ${i.type === "CONTACT" ? "contact inquiry" : "consultation booking"} from ${i.createdAt.toISOString().slice(0, 10)}` } };
    },
  });
}
