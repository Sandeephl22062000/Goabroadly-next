import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withFaqs } from "@/lib/landing";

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
