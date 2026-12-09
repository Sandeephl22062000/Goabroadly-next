import "server-only";
import { z } from "zod";
import {
  blogSectionSchema, relatedLinkSchema, stepItemSchema, stringListSchema, titledItemSchema, universitySchema,
  type BlogPostInput, type CountryInput, type GuideInput, type ServiceInput,
} from "@ga/shared";
import { dateToDay, isIconName } from "@ga/shared";
import { prisma } from "./db";

// Rows from the database in the shape the edit forms work with (null when the row doesn't exist).
const list = stringListSchema(10_000);
const faqSelect = { orderBy: { sortOrder: "asc" }, select: { id: true, question: true, answer: true } } as const;
const icon = (v: string) => (isIconName(v) ? v : "check");

export async function loadService(id: string): Promise<ServiceInput | null> {
  const s = await prisma.service.findUnique({ where: { id }, include: { faqs: faqSelect } });
  if (!s) return null;
  return {
    slug: s.slug, name: s.name, intro: s.intro, overview: list.parse(s.overview), benefits: z.array(titledItemSchema).parse(s.benefits),
    steps: z.array(stepItemSchema).parse(s.steps), why: z.array(titledItemSchema).parse(s.why), icon: icon(s.icon), tint: s.tint,
    stage: s.stage, status: s.status, faqs: s.faqs,
  };
}

export async function loadCountry(id: string): Promise<CountryInput | null> {
  const c = await prisma.country.findUnique({ where: { id }, include: { faqs: faqSelect } });
  if (!c) return null;
  return {
    slug: c.slug, name: c.name, shortName: c.shortName, city: c.city, airportCode: c.airportCode, region: c.region, ink: c.ink,
    landmarkIndex: c.landmarkIndex, tag: c.tag, overview: list.parse(c.overview), helps: list.parse(c.helps), visaName: c.visaName,
    visaRequirements: list.parse(c.visaRequirements), visaProcessingTime: c.visaProcessingTime ?? "", visaHelps: list.parse(c.visaHelps),
    why: list.parse(c.why), universities: z.array(universitySchema).parse(c.universities), careers: list.parse(c.careers),
    status: c.status, faqs: c.faqs, seoTitle: c.seoTitle ?? "", seoDescription: c.seoDescription ?? "", ogImageId: c.ogImageId,
  };
}

export async function loadGuide(countryId: string): Promise<GuideInput | null> {
  const g = await prisma.studyGuide.findUnique({ where: { countryId }, include: { faqs: faqSelect } });
  if (!g) return null;
  return {
    summary: g.summary, intro: list.parse(g.intro), universities: list.parse(g.universities), fees: list.parse(g.fees),
    scholarships: list.parse(g.scholarships), life: list.parse(g.life), visa: list.parse(g.visa), status: g.status, faqs: g.faqs,
    seoTitle: g.seoTitle ?? "", seoDescription: g.seoDescription ?? "", ogImageId: g.ogImageId,
  };
}

export async function loadPost(id: string): Promise<BlogPostInput | null> {
  const p = await prisma.blogPost.findUnique({ where: { id } });
  if (!p) return null;
  return {
    slug: p.slug, title: p.title, shortTitle: p.shortTitle, excerpt: p.excerpt, categoryId: p.categoryId, stageId: p.stageId,
    publishedAt: dateToDay(p.publishedAt), intro: list.parse(p.intro), sections: z.array(blogSectionSchema).parse(p.sections),
    takeaways: list.parse(p.takeaways), related: z.array(relatedLinkSchema).parse(p.related), color: p.color, icon: icon(p.icon),
    status: p.status, seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "", ogImageId: p.ogImageId,
  };
}
