import type { MetadataRoute } from "next";
import { LEGAL } from "@/lib/site";
import { getCountries } from "@/lib/data/countries";
import { getGuides } from "@/lib/data/guides";
import { getPosts } from "@/lib/data/blog";

const site = () => (process.env.SITE_URL || "https://www.goabroadly.in").replace(/\/$/, "");

// every public page: the fixed ones, then each country, study guide and blog post from the database
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = site();
  const [countries, guides, posts] = await Promise.all([getCountries(), getGuides(), getPosts()]);
  const fixed = ["", "/about", "/services", "/visa-types", "/countries", "/study-abroad", "/blog", "/contact", "/free-assessment", "/student-reviews"];
  return [
    ...fixed.map(p => ({ url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...countries.map(c => ({ url: `${base}/countries/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...guides.map(g => ({ url: `${base}/study-abroad/${g.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...posts.map(p => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...(LEGAL as string[]).map(l => ({ url: `${base}/${l}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
