import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { list, para, type RichDoc } from "@ga/shared/richtext";
import RichText from "@/components/RichText";

const html = (doc: RichDoc) => renderToStaticMarkup(<RichText doc={doc} />);

describe("RichText", () => {
  it("renders the markup the posts have always had", () => {
    const doc: RichDoc = { type: "doc", content: [para("Most strong statements follow a similar shape:"), list(["An opening", "Your background"], true), para("Then edit."), list(["Tick one", "Tick two"])] };
    expect(html(doc)).toBe(
      "<p>Most strong statements follow a similar shape:</p><ol><li>An opening</li><li>Your background</li></ol><p>Then edit.</p>" +
      '<ul class="ticks"><li>Tick one</li><li>Tick two</li></ul>',
    );
  });

  it("renders marks and links", () => {
    const doc: RichDoc = { type: "doc", content: [{ type: "paragraph", content: [
      { type: "text", text: "Bold", marks: [{ type: "bold" }] }, { type: "text", text: " " },
      { type: "text", text: "both", marks: [{ type: "bold" }, { type: "italic" }] }, { type: "hardBreak" },
      { type: "text", text: "services", marks: [{ type: "link", attrs: { href: "/services#sop-writing" } }] }, { type: "text", text: " " },
      { type: "text", text: "elsewhere", marks: [{ type: "link", attrs: { href: "https://example.com" } }] },
    ] }] };
    expect(html(doc)).toBe('<p><strong>Bold</strong> <em><strong>both</strong></em><br/><a href="/services#sop-writing">services</a> <a href="https://example.com" rel="noopener noreferrer">elsewhere</a></p>');
  });

  it("never turns stored text into HTML", () => {
    const out = html({ type: "doc", content: [para('<script>alert("x")</script><img src=x onerror=alert(1)>')] });
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;script&gt;");
  });
});
