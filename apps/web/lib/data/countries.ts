import "server-only";
import { z } from "zod";
import { CACHE_TAGS, REGION_SLUG } from "@ga/shared/constants";
import { stringListSchema, universitySchema } from "@ga/shared";
import { prisma } from "../server/db";
import { cached, uploadUrl } from "./cache";
import { toFaqs, type Faq } from "./services";

// what every component that draws a country needs (postcards, cards, menus, the departures board)
export type CountryCard = {
  slug: string;
  name: string;
  short: string;
  city: string;
  code: string;
  lm: number;
  ink: string;
  // the lowercase region keys the markup has always used
  region: string;
  tag: string;
  visaName: string;
  visaTime: string;
  hasGuide: boolean;
};

export type CountryView = CountryCard & {
  overview: string[];
  helps: string[];
  visa: { name: string; req: string[]; time: string; helps: string[] };
  why: string[];
  unis: [string, string][];
  careers: string[];
  faq: Faq[];
  seoTitle: string | null;
  seoDescription: string | null;
  ogImage: { url: string; alt: string } | null;
};

const cardSelect = {
  slug: true, name: true, shortName: true, city: true, airportCode: true, landmarkIndex: true, ink: true, region: true,
  tag: true, visaName: true, visaProcessingTime: true,
  guide: { select: { status: true } },
} as const;

type CardRow = {
  slug: string; name: string; shortName: string; city: string; airportCode: string; landmarkIndex: number; ink: string;
  region: keyof typeof REGION_SLUG; tag: string; visaName: string; visaProcessingTime: string | null; guide: { status: string } | null;
};
const toCard = (r: CardRow): CountryCard => ({
  slug: r.slug, name: r.name, short: r.shortName, city: r.city, code: r.airportCode, lm: r.landmarkIndex, ink: r.ink,
  region: REGION_SLUG[r.region], tag: r.tag, visaName: r.visaName, visaTime: r.visaProcessingTime ?? "",
  hasGuide: r.guide?.status === "PUBLISHED",
});

/** Every published country, in site order. */
export const getCountries = cached(
  async (): Promise<CountryCard[]> =>
    (await prisma.country.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: cardSelect })).map(toCard),
  "countries:all",
  [CACHE_TAGS.countries, CACHE_TAGS.guides],
);

/** One published country with its full guide content, or null. */
export const getCountry = cached(
  async (slug: string): Promise<CountryView | null> => {
    const r = await prisma.country.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: {
        ...cardSelect, overview: true, helps: true, visaRequirements: true, visaHelps: true, why: true, universities: true, careers: true,
        seoTitle: true, seoDescription: true, ogImage: { select: { path: true, alt: true } },
        faqs: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } },
      },
    });
    if (!r) return null;
    const list = stringListSchema(5000);
    return {
      ...toCard(r),
      overview: list.parse(r.overview),
      helps: list.parse(r.helps),
      visa: { name: r.visaName, req: list.parse(r.visaRequirements), time: r.visaProcessingTime ?? "", helps: list.parse(r.visaHelps) },
      why: list.parse(r.why),
      unis: z.array(universitySchema).parse(r.universities).map(u => [u.name, u.description]),
      careers: list.parse(r.careers),
      faq: toFaqs(r.faqs),
      seoTitle: r.seoTitle, seoDescription: r.seoDescription,
      ogImage: r.ogImage ? { url: uploadUrl(r.ogImage.path), alt: r.ogImage.alt } : null,
    };
  },
  "countries:one",
  [CACHE_TAGS.countries, CACHE_TAGS.guides, CACHE_TAGS.faqs],
);
