import "server-only";
import { CACHE_TAGS, REGION_SLUG } from "@ga/shared/constants";
import { stringListSchema } from "@ga/shared";
import { prisma } from "../server/db";
import { cached, uploadUrl } from "./cache";
import { toFaqs, type Faq } from "./services";

// the country fields the guide postcards use
export type GuideCountry = { slug: string; name: string; code: string; lm: number; ink: string; region: string };
export type GuideCard = { slug: string; summary: string; country: GuideCountry };
export type GuideView = GuideCard & {
  intro: string[];
  unis: string[];
  fees: string[];
  schol: string[];
  life: string[];
  visa: string[];
  faq: Faq[];
  seoTitle: string | null;
  seoDescription: string | null;
  ogImage: { url: string; alt: string } | null;
};

const countrySelect = { slug: true, name: true, airportCode: true, landmarkIndex: true, ink: true, region: true } as const;
const toCountry = (c: { slug: string; name: string; airportCode: string; landmarkIndex: number; ink: string; region: keyof typeof REGION_SLUG }): GuideCountry => ({
  slug: c.slug, name: c.name, code: c.airportCode, lm: c.landmarkIndex, ink: c.ink, region: REGION_SLUG[c.region],
});
// a guide is shown when it and its country are both published
const visible = { status: "PUBLISHED", country: { status: "PUBLISHED" } } as const;

/** Every visible study guide, in /study-abroad order. */
export const getGuides = cached(
  async (): Promise<GuideCard[]> =>
    (await prisma.studyGuide.findMany({ where: visible, orderBy: { sortOrder: "asc" }, select: { summary: true, country: { select: countrySelect } } }))
      .map(g => ({ slug: g.country.slug, summary: g.summary, country: toCountry(g.country) })),
  "guides:all",
  [CACHE_TAGS.guides, CACHE_TAGS.countries],
);

/** One visible guide by its country's slug, or null. */
export const getGuide = cached(
  async (slug: string): Promise<GuideView | null> => {
    const g = await prisma.studyGuide.findFirst({
      where: { ...visible, country: { slug, status: "PUBLISHED" } },
      select: {
        summary: true, intro: true, universities: true, fees: true, scholarships: true, life: true, visa: true,
        seoTitle: true, seoDescription: true, ogImage: { select: { path: true, alt: true } }, country: { select: countrySelect },
        faqs: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } },
      },
    });
    if (!g) return null;
    const list = stringListSchema(5000);
    return {
      slug: g.country.slug, summary: g.summary, country: toCountry(g.country),
      intro: list.parse(g.intro), unis: list.parse(g.universities), fees: list.parse(g.fees), schol: list.parse(g.scholarships),
      life: list.parse(g.life), visa: list.parse(g.visa), faq: toFaqs(g.faqs),
      seoTitle: g.seoTitle, seoDescription: g.seoDescription,
      ogImage: g.ogImage ? { url: uploadUrl(g.ogImage.path), alt: g.ogImage.alt } : null,
    };
  },
  "guides:one",
  [CACHE_TAGS.guides, CACHE_TAGS.countries, CACHE_TAGS.faqs],
);
