// The rich-text format used for blog post sections: a small, fixed subset of the Tiptap/ProseMirror JSON document.
// Only these nodes and marks exist, so a stored document can never carry raw HTML or script. The public site renders
// it with its own React renderer (apps/web/components/RichText.tsx); the admin edits it with Tiptap.
import { z } from "zod";

const safeHref = z
  .string()
  .trim()
  .max(500)
  .refine(h => /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(h), "Links must start with /, #, https://, mailto: or tel:");

export const markSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }),
  z.object({ type: z.literal("italic") }),
  z.object({ type: z.literal("link"), attrs: z.looseObject({ href: safeHref }) }),
]);
export type RichMark = z.infer<typeof markSchema>;

export const textNodeSchema = z.object({
  type: z.literal("text"),
  text: z.string().min(1),
  marks: z.array(markSchema).optional(),
});
export type RichText = z.infer<typeof textNodeSchema>;

export const hardBreakSchema = z.object({ type: z.literal("hardBreak") });

const inline = z.union([textNodeSchema, hardBreakSchema]);
export type RichInline = z.infer<typeof inline>;

export const paragraphSchema = z.object({
  type: z.literal("paragraph"),
  content: z.array(inline).optional(),
});
export type RichParagraph = z.infer<typeof paragraphSchema>;

export const listItemSchema = z.object({
  type: z.literal("listItem"),
  content: z.array(paragraphSchema).min(1),
});
export type RichListItem = z.infer<typeof listItemSchema>;

export const bulletListSchema = z.object({ type: z.literal("bulletList"), content: z.array(listItemSchema).min(1) });
export const orderedListSchema = z.object({
  type: z.literal("orderedList"),
  attrs: z.looseObject({ start: z.number().int().optional() }).optional(),
  content: z.array(listItemSchema).min(1),
});

export const blockSchema = z.discriminatedUnion("type", [paragraphSchema, bulletListSchema, orderedListSchema]);
export type RichBlock = z.infer<typeof blockSchema>;

export const richDocSchema = z.object({
  type: z.literal("doc"),
  content: z.array(blockSchema),
});
export type RichDoc = z.infer<typeof richDocSchema>;

/** The plain text of some inline nodes (a hard break counts as a space). */
export const inlineText = (nodes: readonly RichInline[] | undefined): string =>
  (nodes ?? []).map(n => (n.type === "text" ? n.text : " ")).join("");

/** All the words of a document, one block or list item per entry. */
export function docTextParts(doc: RichDoc): string[] {
  return doc.content.flatMap(b =>
    b.type === "paragraph" ? [inlineText(b.content)] : b.content.flatMap(li => li.content.map(p => inlineText(p.content))),
  );
}

// ── builders, used by the seed and the tests ──
export const text = (t: string): RichText => ({ type: "text", text: t });
export const para = (t: string): RichParagraph => ({ type: "paragraph", content: t ? [text(t)] : [] });
export const list = (items: readonly string[], ordered = false): RichBlock =>
  ordered
    ? { type: "orderedList", attrs: { start: 1 }, content: items.map(i => ({ type: "listItem", content: [para(i)] })) }
    : { type: "bulletList", content: items.map(i => ({ type: "listItem", content: [para(i)] })) };
export const emptyDoc = (): RichDoc => ({ type: "doc", content: [] });
