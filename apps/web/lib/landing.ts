// Fills the home page template (templates/landing.html) with the FAQs, the booking form's time slots, the WhatsApp
// button and the footer's phone and email from the database.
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

const TIME_SELECT = '<select id="b-time"';

/** The template with the booking form's time slots replaced (after its "Select…" placeholder, escaped as text). */
export function withTimes(html: string, times: readonly string[]): string {
  const start = html.indexOf(TIME_SELECT), end = html.indexOf("</select>", start);
  if (start < 0 || end < 0) throw new Error("landing.html: booking time slots not found");
  const placeholderEnd = html.indexOf("</option>", start) + "</option>".length;
  if (placeholderEnd <= start || placeholderEnd > end) throw new Error("landing.html: booking time placeholder not found");
  return html.slice(0, placeholderEnd) + times.map(t => `<option>${esc(t)}</option>`).join("") + html.slice(end);
}

const WA_LINK = /(<a class="wa-fab" id="waLink" href=")[^"]*(" target="_blank" rel="noopener" aria-label=")[^"]*(")/;
const WA_TIP = /(<span class="wa-tip" aria-hidden="true">)[^<]*(<\/span>)/;

/** The template with the WhatsApp button's link (number and message) and label filled in, escaped. */
export function withWhatsApp(html: string, button: { href: string; label: string }): string {
  if (!WA_LINK.test(html) || !WA_TIP.test(html)) throw new Error("landing.html: WhatsApp button not found");
  return html
    .replace(WA_LINK, (_, a: string, b: string, c: string) => `${a}${esc(button.href)}${b}${esc(button.label)}${c}`)
    .replace(WA_TIP, (_, a: string, b: string) => `${a}${esc(button.label)}${b}`);
}

const FOOTER_CONTACT = /(<h3>Get in Touch<\/h3><ul><li><a href=")[^"]*(">)[^<]*(<\/a><\/li><li><a href=")[^"]*(">)[^<]*(<\/a>)/;

/** The template with the footer's phone and email (as set in the admin) filled in, escaped. */
export function withContact(html: string, c: { phone: string; email: string; tel: string; mail: string }): string {
  if (!FOOTER_CONTACT.test(html)) throw new Error("landing.html: footer phone and email not found");
  return html.replace(FOOTER_CONTACT, (_, a: string, b: string, cc: string, d: string, e: string) =>
    `${a}${esc(c.tel)}${b}${esc(c.phone)}${cc}${esc(c.mail)}${d}${esc(c.email)}${e}`);
}
