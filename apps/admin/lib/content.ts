import "server-only";
import { z } from "zod";
import { faqItemSchema, type FaqItem } from "@ga/shared";
import type { FaqScope, PublishStatus } from "@ga/db";
import { ActionError, type Tx } from "./actions";

type FaqOwner = { serviceId: string } | { countryId: string } | { guideId: string };

/** Replaces an item's FAQs with the edited list, keeping their order. Returns the before/after for the audit diff. */
export async function replaceFaqs(tx: Tx, scope: FaqScope, owner: FaqOwner, faqs: FaqItem[]) {
  const before = await tx.faq.findMany({ where: owner, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } });
  await tx.faq.deleteMany({ where: owner });
  if (faqs.length) {
    await tx.faq.createMany({ data: faqs.map((f, i) => ({ ...owner, scope, question: f.question, answer: f.answer, sortOrder: i, status: "PUBLISHED" as PublishStatus })) });
  }
  const after = faqs.map(f => ({ question: f.question, answer: f.answer }));
  return JSON.stringify(before) === JSON.stringify(after) ? null : { faqs: [before, after] as [unknown, unknown] };
}

export const faqsOf = (rows: { id: string; question: string; answer: string }[]): FaqItem[] => z.array(faqItemSchema).parse(rows);

export const idSchema = z.object({ id: z.string().min(1) });
export const statusInput = z.object({ id: z.string().min(1), status: z.enum(["DRAFT", "PUBLISHED"]) });

/** For reorder actions: the new order must contain exactly the rows being ordered, once each. */
export function assertSameSet(ids: string[], expected: string[]) {
  const a = [...ids].sort(), b = [...expected].sort();
  if (a.length !== b.length || a.some((x, i) => x !== b[i])) {
    throw new ActionError("The list changed while you were reordering it. Please reload the page and try again.");
  }
}
