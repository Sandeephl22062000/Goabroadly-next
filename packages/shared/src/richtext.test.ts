import { describe, expect, it } from "vitest";
import { docTextParts, list, para, richDocSchema } from "./richtext";

describe("richDocSchema", () => {
  it("accepts the editor's documents", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Bold", marks: [{ type: "bold" }] }, { type: "hardBreak" }, { type: "text", text: "and a ", marks: [{ type: "italic" }] }, { type: "text", text: "link", marks: [{ type: "link", attrs: { href: "/contact", target: null, rel: "noopener" } }] }] },
        { type: "orderedList", attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "One" }] }] }] },
      ],
    };
    expect(richDocSchema.safeParse(doc).success).toBe(true);
  });
  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>", "//evil.example", "vbscript:x"])("refuses the link %s", href => {
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] }] };
    expect(richDocSchema.safeParse(doc).success).toBe(false);
  });
  it("refuses nodes and marks the site can't show", () => {
    expect(richDocSchema.safeParse({ type: "doc", content: [{ type: "heading", content: [] }] }).success).toBe(false);
    expect(richDocSchema.safeParse({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "code" }] }] }] }).success).toBe(false);
    expect(richDocSchema.safeParse({ type: "doc", content: [{ type: "paragraph", content: [{ type: "html", text: "<script>" }] }] }).success).toBe(false);
  });
});

describe("docTextParts", () => {
  it("lists the text of every paragraph and list item", () => {
    expect(docTextParts({ type: "doc", content: [para("Intro"), list(["a", "b"], true), para("Outro")] })).toEqual(["Intro", "a", "b", "Outro"]);
  });
});
