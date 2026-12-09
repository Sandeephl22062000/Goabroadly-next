"use server";
// Server actions for the home page's FAQ list. (A service's, country's or guide's FAQs are edited on that item.)
import { z } from "zod";
import { homeFaqSchema, reorderSchema } from "@ga/shared";
import { CACHE_TAGS } from "@ga/shared/constants";
import { diffOf, mutate, type ActionResult } from "@/lib/actions";
import { assertSameSet, idSchema, statusInput } from "@/lib/content";

const TAGS = [CACHE_TAGS.faqs];
const faqInput = homeFaqSchema.extend({ id: z.string().min(1).nullable() });

export async function saveHomeFaq(input: z.input<typeof faqInput>): Promise<ActionResult> {
  return mutate({
    schema: faqInput, input, tags: TAGS,
    run: async ({ id, question, answer, status }, { tx }) => {
      if (!id) {
        const last = await tx.faq.aggregate({ where: { scope: "HOME" }, _max: { sortOrder: true } });
        const row = await tx.faq.create({ data: { scope: "HOME", question, answer, status, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
        return { data: null, message: "Question added", audit: { action: "create", entityType: "Faq", entityId: row.id, summary: `Added home FAQ “${question}”` } };
      }
      const before = await tx.faq.findFirstOrThrow({ where: { id, scope: "HOME" } });
      const after = await tx.faq.update({ where: { id }, data: { question, answer, status } });
      return { data: null, message: "Question saved", audit: { action: "update", entityType: "Faq", entityId: id, summary: `Edited home FAQ “${question}”`, diff: diffOf(before, after) } };
    },
  });
}

export async function setHomeFaqStatus(input: z.input<typeof statusInput>): Promise<ActionResult> {
  return mutate({
    schema: statusInput, input, tags: TAGS,
    run: async ({ id, status }, { tx }) => {
      await tx.faq.findFirstOrThrow({ where: { id, scope: "HOME" } });
      const f = await tx.faq.update({ where: { id }, data: { status }, select: { question: true } });
      const on = status === "PUBLISHED";
      return { data: null, message: on ? "Question published" : "Question hidden", audit: { action: on ? "publish" : "unpublish", entityType: "Faq", entityId: id, summary: `${on ? "Published" : "Hid"} home FAQ “${f.question}”` } };
    },
  });
}

export async function deleteHomeFaq(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      await tx.faq.findFirstOrThrow({ where: { id, scope: "HOME" } });
      const f = await tx.faq.delete({ where: { id }, select: { question: true } });
      return { data: null, message: "Question deleted", audit: { action: "delete", entityType: "Faq", entityId: id, summary: `Deleted home FAQ “${f.question}”` } };
    },
  });
}

export async function reorderHomeFaqs(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.faq.findMany({ where: { scope: "HOME" }, select: { id: true } })).map(f => f.id));
      await Promise.all(ids.map((fid, i) => tx.faq.update({ where: { id: fid }, data: { sortOrder: i } })));
      return { data: null, message: "Order saved", audit: { action: "reorder", entityType: "Faq", summary: "Reordered the home page FAQs", diff: { order: ids } } };
    },
  });
}
