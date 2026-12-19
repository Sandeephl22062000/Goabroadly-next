// The data layer against the seeded test database (packages/db/test/test-db.ts): published content only, in the
// shapes and orders the pages were built for.
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@ga/db";
import { getBlogCategories, getBlogStages, getPost, getPosts } from "@/lib/data/blog";
import { getCountries, getCountry } from "@/lib/data/countries";
import { getHomeFaqs } from "@/lib/data/faqs";
import { getFormChoices } from "@/lib/data/forms";
import { getGuide, getGuides } from "@/lib/data/guides";
import { getServiceLinks, getServices } from "@/lib/data/services";
import { DEFAULT_CONSULTATION_TIMES } from "@ga/shared/settings";
import { POSTS, SERVICES } from "../../../packages/db/seed-data/meta";

afterAll(() => prisma.$disconnect());

describe("services", () => {
  it("come in menu order, in the shapes /services uses", async () => {
    const all = await getServices();
    expect(all.map(s => s.slug)).toEqual(SERVICES);
    const sop = all.find(s => s.slug === "sop-writing");
    expect(sop?.steps[0]).toEqual(["Profile discussion", "Your academic journey, achievements and career objectives", ["Student consultation", "Career goals"]]);
    expect(sop?.faq).toHaveLength(1);
    expect((await getServiceLinks())[0]).toEqual({ slug: "visa-consultation", name: "Visa Consultation", icon: "passport" });
  });
  it("leave drafts out", async () => {
    await prisma.service.update({ where: { slug: "visa-filing" }, data: { status: "DRAFT" } });
    try {
      expect((await getServices()).map(s => s.slug)).not.toContain("visa-filing");
    } finally {
      await prisma.service.update({ where: { slug: "visa-filing" }, data: { status: "PUBLISHED" } });
    }
  });
});

describe("countries and guides", () => {
  it("list every published country, with lowercase region keys", async () => {
    const all = await getCountries();
    expect(all).toHaveLength(12);
    expect(all[0]).toMatchObject({ slug: "uk", short: "UK", code: "LHR", region: "europe", city: "London", hasGuide: true });
    expect(all.find(c => c.slug === "dubai")?.hasGuide).toBe(false);
  });
  it("give one country's full page", async () => {
    const uk = await getCountry("uk");
    expect(uk?.visa.name).toBe("UK Student Visa (previously Tier 4)");
    expect(uk?.unis[0]).toEqual(["Oxford and Cambridge", "Collegiate, research-intensive education"]);
    expect(await getCountry("atlantis")).toBeNull();
  });
  it("only show a guide when it and its country are published", async () => {
    expect((await getGuides()).map(g => g.slug)).toEqual(["uk", "canada", "australia", "usa", "germany", "ireland", "new-zealand", "france", "netherlands", "singapore"]);
    expect(await getGuide("dubai")).toBeNull();
    await prisma.country.update({ where: { slug: "ireland" }, data: { status: "DRAFT" } });
    try {
      expect(await getGuide("ireland")).toBeNull();
      expect((await getGuides()).map(g => g.slug)).not.toContain("ireland");
    } finally {
      await prisma.country.update({ where: { slug: "ireland" }, data: { status: "PUBLISHED" } });
    }
  });
});

describe("blog", () => {
  it("lists posts newest first, in the original order (also for posts sharing a date)", async () => {
    expect((await getPosts()).map(p => p.slug)).toEqual(POSTS);
  });
  it("gives a post with its date label, reading time and sections", async () => {
    const p = await getPost("how-to-write-a-strong-sop");
    expect(p).toMatchObject({ date: "Nov 12, 2026", cat: "Applications", stage: "Apply", short: "Writing your SOP" });
    expect(p?.mins).toBeGreaterThan(0);
    expect(p?.sections.map(s => s.anchor)).toEqual(["what", "structure", "show", "tailor", "mistakes", "edit"]);
    expect(p?.related[0]).toEqual(["/services#sop-writing", "SOP writing support"]);
  });
  it("lists topics and journey stages in order", async () => {
    expect(await getBlogCategories()).toEqual(["Visa Guide", "Applications", "Planning", "Funding", "Study Tips", "Careers"]);
    expect((await getBlogStages()).map(([name]) => name)).toEqual(["Plan", "Apply", "Visa", "Fly", "Settle"]);
  });
});

describe("home FAQs", () => {
  it("are the six from the home page, in order", async () => {
    const faqs = await getHomeFaqs();
    expect(faqs).toHaveLength(6);
    expect(faqs[0]?.question).toBe("How long does the study abroad process take?");
  });
});

describe("form choices", () => {
  it("offer the published countries and services by name, in site order, and the default time slots", async () => {
    const c = await getFormChoices();
    expect(c.countries).toHaveLength(12);
    expect(c.countries[0]).toBe("United Kingdom");
    expect(c.services[0]).toBe("Visa Consultation");
    expect(c.services).toHaveLength(SERVICES.length);
    expect(c.times).toEqual(DEFAULT_CONSULTATION_TIMES);
  });
  it("follow drafts and the saved time slots", async () => {
    await prisma.country.update({ where: { slug: "dubai" }, data: { status: "DRAFT" } });
    await prisma.setting.create({ data: { key: "consultationTimes", value: ["10:30 AM", "04:00 PM"] } });
    try {
      const c = await getFormChoices();
      expect(c.countries).not.toContain("Dubai");
      expect(c.times).toEqual(["10:30 AM", "04:00 PM"]);
    } finally {
      await prisma.country.update({ where: { slug: "dubai" }, data: { status: "PUBLISHED" } });
      await prisma.setting.delete({ where: { key: "consultationTimes" } });
    }
  });
});
