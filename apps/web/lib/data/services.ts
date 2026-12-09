import "server-only";
import { z } from "zod";
import { CACHE_TAGS, type ServiceStageKey } from "@ga/shared/constants";
import { stepItemSchema, stringListSchema, titledItemSchema } from "@ga/shared";
import { prisma } from "../server/db";
import { cached } from "./cache";

export type Faq = [question: string, answer: string];

// a service in the shapes the /services components were written for
export type ServiceView = {
  slug: string;
  name: string;
  intro: string;
  icon: string;
  tint: string;
  stage: ServiceStageKey;
  stageOrder: number;
  overview: string[];
  benefits: [string, string][];
  steps: [string, string, string[]][];
  why: [string, string][];
  faq: Faq[];
};

const faqSelect = { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } } as const;
export const toFaqs = (rows: { question: string; answer: string }[]): Faq[] => rows.map(f => [f.question, f.answer]);

/** Every published service, in menu order. */
export const getServices = cached(
  async (): Promise<ServiceView[]> => {
    const rows = await prisma.service.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true, name: true, intro: true, icon: true, tint: true, stage: true, stageOrder: true,
        overview: true, benefits: true, steps: true, why: true, faqs: faqSelect,
      },
    });
    return rows.map(r => ({
      slug: r.slug, name: r.name, intro: r.intro, icon: r.icon, tint: r.tint, stage: r.stage, stageOrder: r.stageOrder,
      overview: stringListSchema(5000).parse(r.overview),
      benefits: z.array(titledItemSchema).parse(r.benefits).map(b => [b.title, b.text]),
      steps: z.array(stepItemSchema).parse(r.steps).map(s => [s.title, s.text, s.chips]),
      why: z.array(titledItemSchema).parse(r.why).map(w => [w.title, w.text]),
      faq: toFaqs(r.faqs),
    }));
  },
  "services:all",
  [CACHE_TAGS.services, CACHE_TAGS.faqs],
);

export type ServiceLink = { slug: string; name: string; icon: string };

/** The services for the header menu and footer: name and icon only. */
export const getServiceLinks = cached(
  async (): Promise<ServiceLink[]> =>
    prisma.service.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, icon: true } }),
  "services:links",
  [CACHE_TAGS.services],
);
