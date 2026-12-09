import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.SITE_URL || "https://www.goabroadly.in").replace(/\/$/, "");
  return {
    // the home page's frame (/landing.html) is the same page as /, so only / is indexed
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/landing.html"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
