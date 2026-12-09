import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { prisma } from "../server/db";
import { cached } from "./cache";

/** The home page's FAQ list, in order. */
export const getHomeFaqs = cached(
  async (): Promise<{ question: string; answer: string }[]> =>
    prisma.faq.findMany({ where: { scope: "HOME", status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } }),
  "faqs:home",
  [CACHE_TAGS.faqs],
);
