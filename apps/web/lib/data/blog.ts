import "server-only";
import { z } from "zod";
import { CACHE_TAGS, formatPostDate, readingMinutes } from "@ga/shared/constants";
import { topicOf, type BlogTopic } from "@/data/blogTopics";
import { blogSectionSchema, docTextParts, relatedLinkSchema, stringListSchema, type BlogSection } from "@ga/shared";
import { prisma } from "../server/db";
import { cached, uploadUrl } from "./cache";

export type PostView = {
  slug: string;
  title: string;
  short: string;
  cat: string;
  /** one of the four /blog topics (data/blogTopics.ts) */
  topic: BlogTopic;
  stage: string;
  date: string;
  updatedAt: string;
  excerpt: string;
  intro: string[];
  sections: BlogSection[];
  takeaways: string[];
  related: [string, string][];
  color: string;
  icon: string;
  mins: number;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImage: { url: string; alt: string } | null;
};

/** Every published post, newest first (posts with the same date: the most recently created first). */
export const getPosts = cached(
  async (): Promise<PostView[]> => {
    const rows = await prisma.blogPost.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        slug: true, title: true, shortTitle: true, excerpt: true, publishedAt: true, updatedAt: true, intro: true, sections: true,
        takeaways: true, related: true, color: true, icon: true, seoTitle: true, seoDescription: true,
        category: { select: { name: true } }, stage: { select: { name: true } }, ogImage: { select: { path: true, alt: true } },
      },
    });
    return rows.map(r => {
      const intro = stringListSchema(5000).parse(r.intro), takeaways = stringListSchema(5000).parse(r.takeaways);
      const sections = z.array(blogSectionSchema).parse(r.sections);
      // the same words as before: intro, each heading and its text, and the takeaways
      const words = [...intro, ...sections.flatMap(s => [s.heading, ...docTextParts(s.body)]), ...takeaways];
      return {
        slug: r.slug, title: r.title, short: r.shortTitle, cat: r.category.name, topic: topicOf(r.slug, r.category.name), stage: r.stage.name,
        date: formatPostDate(r.publishedAt), updatedAt: r.updatedAt.toISOString(), excerpt: r.excerpt,
        intro, sections, takeaways,
        related: z.array(relatedLinkSchema).parse(r.related).map(l => [l.href, l.label]),
        color: r.color, icon: r.icon, mins: readingMinutes(words),
        seoTitle: r.seoTitle, seoDescription: r.seoDescription,
        ogImage: r.ogImage ? { url: uploadUrl(r.ogImage.path), alt: r.ogImage.alt } : null,
      };
    });
  },
  "blog:posts",
  [CACHE_TAGS.blog],
);

export async function getPost(slug: string): Promise<PostView | null> {
  return (await getPosts()).find(p => p.slug === slug) ?? null;
}

/** Category names in their filter order. */
export const getBlogCategories = cached(
  async (): Promise<string[]> => (await prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true } })).map(c => c.name),
  "blog:categories",
  [CACHE_TAGS.blog],
);

/** The reading-path stages: [name, what it is about]. */
export const getBlogStages = cached(
  async (): Promise<[string, string][]> =>
    (await prisma.blogStage.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, description: true } })).map(s => [s.name, s.description]),
  "blog:stages",
  [CACHE_TAGS.blog],
);
