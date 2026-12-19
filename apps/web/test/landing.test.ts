import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_CONSULTATION_TIMES } from "@ga/shared/settings";
import { DEFAULT_CONTACT, mailHref, telHref } from "@ga/shared/contact";
import { DEFAULT_WHATSAPP, whatsappLink } from "@ga/shared/whatsapp";
import { withContact, withFaqs, withTimes, withWhatsApp } from "@/lib/landing";

const template = fs.readFileSync(path.join(__dirname, "..", "templates", "landing.html"), "utf8");
const seeded = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "..", "packages", "db", "seed-data", "home-faqs.json"), "utf8")) as { question: string; answer: string }[];

describe("withFaqs", () => {
  it("gives back the page exactly as it was, for the seeded FAQs", () => {
    expect(withFaqs(template, seeded)).toBe(template);
  });
  it("puts edited FAQs in, escaped, with the first one open", () => {
    const out = withFaqs(template, [{ question: "Is <b>this</b> new?", answer: "Yes & it's \"quoted\"." }, { question: "Second?", answer: "Two." }]);
    expect(out).toContain('<details name="faq" open><summary>Is &lt;b&gt;this&lt;/b&gt; new?</summary><p>Yes &amp; it\'s &quot;quoted&quot;.</p></details>');
    expect(out).toContain('<details name="faq"><summary>Second?</summary><p>Two.</p></details>');
    expect(out.match(/<details name="faq"/g)).toHaveLength(2);
    // everything around the list is untouched
    expect(out.slice(0, template.indexOf('<details name="faq"'))).toBe(template.slice(0, template.indexOf('<details name="faq"')));
  });
  it("copes with no FAQs at all", () => {
    expect(withFaqs(template, []).match(/<details name="faq"/g)).toBeNull();
  });
});

describe("withTimes", () => {
  it("gives back the page exactly as it was, for the default time slots", () => {
    expect(withTimes(template, DEFAULT_CONSULTATION_TIMES)).toBe(template);
  });
  it("puts the admin's slots in after the placeholder, and nothing else changes", () => {
    const out = withTimes(template, ["08:30 AM", "06:00 PM"]);
    expect(out).toContain('<option value="">Select consultation time slot</option><option>08:30 AM</option><option>06:00 PM</option></select>');
    expect(out).not.toContain("<option>09:00 AM</option>");
    expect(out.slice(0, out.indexOf('<select id="b-time"'))).toBe(template.slice(0, template.indexOf('<select id="b-time"')));
  });
});

describe("withWhatsApp", () => {
  it("gives back the page exactly as it was, for the default button", () => {
    expect(withWhatsApp(template, { href: whatsappLink(DEFAULT_WHATSAPP), label: DEFAULT_WHATSAPP.label })).toBe(template);
  });
  it("puts in the admin's number, message and label, escaped", () => {
    const out = withWhatsApp(template, { href: whatsappLink({ number: "919999999999", message: "Fees & visas?" }), label: 'Talk to "us" <now>' });
    expect(out).toContain('href="https://wa.me/919999999999?text=Fees%20%26%20visas%3F"');
    expect(out).toContain('aria-label="Talk to &quot;us&quot; &lt;now&gt;"');
    expect(out).toContain('<span class="wa-tip" aria-hidden="true">Talk to &quot;us&quot; &lt;now&gt;</span>');
  });
});

describe("withContact", () => {
  const filled = (c: { phone: string; email: string }) => ({ ...c, tel: telHref(c.phone), mail: mailHref(c.email) });
  it("gives back the page exactly as it was, for the default phone and email", () => {
    expect(withContact(template, filled(DEFAULT_CONTACT))).toBe(template);
  });
  it("puts the admin's phone and email in the footer", () => {
    const out = withContact(template, filled({ phone: "+91 63543 94156", email: "hello@example.com" }));
    expect(out).toContain('<h3>Get in Touch</h3><ul><li><a href="tel:+916354394156">+91 63543 94156</a></li><li><a href="mailto:hello@example.com">hello@example.com</a></li>');
  });
});
