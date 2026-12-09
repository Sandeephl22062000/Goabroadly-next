import { describe, expect, it } from "vitest";
import { blogPostSchema, countrySchema, relatedLinkSchema, serviceSchema, slugSchema } from "./content";
import { emptyDoc, list, para } from "./richtext";

const service = {
  slug: "sop-writing", name: "SOP Writing", intro: "Personalised SOPs.", overview: ["One."], benefits: [{ title: "A", text: "B" }],
  steps: [{ title: "Draft", text: "We draft it.", chips: ["Custom writing"] }], why: [{ title: "C", text: "D" }],
  icon: "pen", tint: "#2F6BFF", stage: "APPLY", status: "PUBLISHED", faqs: [{ question: "Q?", answer: "A." }],
} as const;

describe("serviceSchema", () => {
  it("accepts a complete service", () => expect(serviceSchema.safeParse(service).success).toBe(true));
  it("needs at least one benefit, step and reason", () => {
    for (const k of ["benefits", "steps", "why"] as const) expect(serviceSchema.safeParse({ ...service, [k]: [] }).success).toBe(false);
  });
  it("only takes known icons and #RRGGBB colours", () => {
    expect(serviceSchema.safeParse({ ...service, icon: "skull" }).success).toBe(false);
    expect(serviceSchema.safeParse({ ...service, tint: "red" }).success).toBe(false);
  });
  it("trims text and refuses blank list items", () => {
    expect(serviceSchema.parse({ ...service, name: "  SOP Writing  " }).name).toBe("SOP Writing");
    expect(serviceSchema.safeParse({ ...service, overview: ["   "] }).success).toBe(false);
  });
});

describe("slugSchema", () => {
  it.each(["uk", "new-zealand", "top-5-tips"])("accepts %s", s => expect(slugSchema.safeParse(s).success).toBe(true));
  it.each(["UK", "new zealand", "-uk", "uk-", "a--b", "../x", ""])("refuses %s", s => expect(slugSchema.safeParse(s).success).toBe(false));
});

describe("countrySchema", () => {
  const country = {
    slug: "uk", name: "United Kingdom", shortName: "UK", city: "London", airportCode: "LHR", region: "EUROPE", ink: "#23469E", landmarkIndex: 0,
    tag: "Study.", overview: ["One."], helps: [], visaName: "UK Student Visa", visaRequirements: ["CAS"], visaProcessingTime: "", visaHelps: [],
    why: [], universities: [{ name: "Oxford", description: "Old" }], careers: [], status: "DRAFT", faqs: [], seoTitle: "", seoDescription: "", ogImageId: null,
  } as const;
  it("turns empty optional text into null", () => {
    const d = countrySchema.parse(country);
    expect(d.visaProcessingTime).toBeNull();
    expect(d.seoTitle).toBeNull();
  });
  it("wants a three-letter airport code", () => expect(countrySchema.safeParse({ ...country, airportCode: "LON1" }).success).toBe(false));
});

describe("blog posts", () => {
  const post = {
    slug: "a-post", title: "A post", shortTitle: "A post", excerpt: "About it.", categoryId: "c1", stageId: "s1", publishedAt: "2026-11-12",
    intro: ["Intro."], sections: [{ anchor: "first", heading: "First", body: { type: "doc", content: [para("Text"), list(["a", "b"])] } }],
    takeaways: [], related: [{ href: "/services#sop-writing", label: "SOP writing" }], color: "#B4530F", icon: "pen", status: "PUBLISHED",
    seoTitle: "", seoDescription: "", ogImageId: null,
  } as const;
  it("accepts a post", () => expect(blogPostSchema.safeParse(post).success).toBe(true));
  it("needs each section's anchor to be unique", () => {
    const s = post.sections[0];
    expect(blogPostSchema.safeParse({ ...post, sections: [s, s] }).success).toBe(false);
  });
  it("keeps related links on this site", () => {
    expect(relatedLinkSchema.safeParse({ href: "https://evil.example", label: "x" }).success).toBe(false);
    expect(relatedLinkSchema.safeParse({ href: "//evil.example", label: "x" }).success).toBe(false);
  });
  it("accepts an empty section body", () => {
    expect(blogPostSchema.safeParse({ ...post, sections: [{ anchor: "a", heading: "A", body: emptyDoc() }] }).success).toBe(true);
  });
});
