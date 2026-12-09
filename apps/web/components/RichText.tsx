// Renders a blog section's rich-text document (packages/shared/src/richtext.ts) as the markup the posts have always
// used: paragraphs, tick lists (<ul class="ticks">) and numbered lists. It builds React elements from a fixed set of
// node types, so stored content can never inject HTML or script. Server component.
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { inlineText, type RichBlock, type RichDoc, type RichInline, type RichParagraph } from "@ga/shared/richtext";

function Inline({ nodes }: { nodes: readonly RichInline[] | undefined }): ReactNode {
  return (nodes ?? []).map((n, i) => {
    if (n.type === "hardBreak") return <br key={i} />;
    let out: ReactNode = n.text;
    for (const m of n.marks ?? []) {
      if (m.type === "bold") out = <strong>{out}</strong>;
      else if (m.type === "italic") out = <em>{out}</em>;
      else if (m.type === "link") {
        const href = m.attrs.href;
        out = href.startsWith("/") ? <Link href={href}>{out}</Link> : <a href={href} rel="noopener noreferrer">{out}</a>;
      }
    }
    return <Fragment key={i}>{out}</Fragment>;
  });
}

// a list item's paragraphs sit directly in the <li>, as the posts always had them (several are joined by line breaks)
const ItemBody = ({ paras }: { paras: readonly RichParagraph[] }) =>
  paras.map((p, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      <Inline nodes={p.content} />
    </Fragment>
  ));

// keys follow the text, as the static pages did, so React keeps the same element identity
const keyOf = (b: RichBlock, i: number) =>
  b.type === "paragraph" ? `p:${inlineText(b.content)}:${i}` : `${b.type}:${i}`;

export default function RichText({ doc }: { doc: RichDoc }) {
  return doc.content.map((b, i) => {
    if (b.type === "paragraph") return <p key={keyOf(b, i)}><Inline nodes={b.content} /></p>;
    const items = b.content.map((li, k) => <li key={k}><ItemBody paras={li.content} /></li>);
    return b.type === "orderedList" ? <ol key={keyOf(b, i)}>{items}</ol> : <ul key={keyOf(b, i)} className="ticks">{items}</ul>;
  });
}
