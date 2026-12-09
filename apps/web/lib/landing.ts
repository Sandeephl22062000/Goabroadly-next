// Fills the home page template (templates/landing.html) with the FAQs from the database.
const FAQ_START = '<details name="faq"';
const FAQ_END = '<p style="text-align:center;margin-top:24px';

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The template with its FAQ list replaced (escaped as text); the first question starts open, as it always has. */
export function withFaqs(html: string, faqs: readonly { question: string; answer: string }[]): string {
  const start = html.indexOf(FAQ_START), end = html.indexOf(FAQ_END, start);
  if (start < 0 || end < 0) throw new Error("landing.html: FAQ list not found");
  // keep the template's own line breaks and indentation around the list
  const block = html.slice(start, end), lastClose = block.lastIndexOf("</details>") + "</details>".length;
  const indent = block.match(/<\/details>(\s*)<details/)?.[1] ?? "\n    ";
  const items = faqs.map((f, i) => `<details name="faq"${i === 0 ? " open" : ""}><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`);
  return html.slice(0, start) + items.join(indent) + block.slice(lastClose) + html.slice(end);
}
