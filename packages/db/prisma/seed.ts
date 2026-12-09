// Fills the database with the content of the static site (packages/db/seed-data) and creates the first SUPER_ADMIN.
// Safe to run again: rows are matched by slug and updated, each item's FAQs are replaced, and an existing admin
// keeps its password. Every row is checked with the same Zod schemas the admin panel uses before it is written.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  blogPostSchema,
  countrySchema,
  guideSchema,
  homeFaqSchema,
  list,
  para,
  parsePostDate,
  serviceSchema,
  slugify,
  type RichBlock,
} from "@ga/shared";
import { type Prisma, PrismaClient } from "@prisma/client";
import { CITY, COUNTRIES, GUIDES, POST_CATS, POST_META, POST_STAGES, POSTS, SERVICE_STAGE_OF, SERVICES, SHORT, SVC_ICON, TINTS } from "../seed-data/meta";

const prisma = new PrismaClient();
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "seed-data");

// ── the JSON files' own shapes ──
const pair = z.tuple([z.string(), z.string()]);
const faqJson = z.array(pair).optional().default([]);
const serviceJson = z.object({
  slug: z.string(), name: z.string(), intro: z.string(), overview: z.array(z.string()), benefits: z.array(pair),
  steps: z.array(z.union([z.tuple([z.string(), z.string()]), z.tuple([z.string(), z.string(), z.array(z.string())])])),
  why: z.array(pair), faq: faqJson,
});
const countryJson = z.object({
  slug: z.string(), name: z.string(), tag: z.string(), overview: z.array(z.string()), helps: z.array(z.string()),
  visa: z.object({ name: z.string(), req: z.array(z.string()), time: z.string().optional(), helps: z.array(z.string()) }),
  why: z.array(z.string()), unis: z.array(pair), careers: z.array(z.string()), faq: faqJson,
});
const guideJson = z.object({
  slug: z.string(), summary: z.string(), intro: z.array(z.string()), unis: z.array(z.string()), fees: z.array(z.string()),
  schol: z.array(z.string()), life: z.array(z.string()), visa: z.array(z.string()), faq: faqJson,
});
const postJson = z.object({
  slug: z.string(), title: z.string(), short: z.string(), cat: z.string(), stage: z.string(), date: z.string(), excerpt: z.string(),
  intro: z.array(z.string()),
  sections: z.array(z.object({
    id: z.string(), h: z.string(), p: z.array(z.string()).optional(), list: z.array(z.string()).optional(),
    ordered: z.boolean().optional(), after: z.array(z.string()).optional(),
  })),
  takeaways: z.array(z.string()), related: z.array(pair),
});

const read = <T extends z.ZodType>(schema: T, folder: string, slug: string): z.output<T> =>
  schema.parse(JSON.parse(fs.readFileSync(path.join(dir, folder, `${slug}.json`), "utf8")));
const json = (v: unknown): Prisma.InputJsonValue => v as Prisma.InputJsonValue;
const faqRows = (faq: [string, string][]) => faq.map(([question, answer], i) => ({ question, answer, sortOrder: i }));
const noSeo = { seoTitle: "", seoDescription: "", ogImageId: null };

async function seedServices() {
  const stageOrder = new Map(SERVICE_STAGE_OF.flatMap(([stage, slugs]) => slugs.map((s, i) => [s, { stage, i }] as const)));
  for (const [i, slug] of SERVICES.entries()) {
    const j = read(serviceJson, "services", slug), place = stageOrder.get(slug);
    if (!place) throw new Error(`Service ${slug} has no stage`);
    const d = serviceSchema.parse({
      slug, name: j.name, intro: j.intro, overview: j.overview,
      benefits: j.benefits.map(([title, text]) => ({ title, text })),
      steps: j.steps.map(([title, text, chips = []]) => ({ title, text, chips })),
      why: j.why.map(([title, text]) => ({ title, text })),
      icon: SVC_ICON[i], tint: TINTS[i % TINTS.length], stage: place.stage, status: "PUBLISHED",
      faqs: j.faq.map(([question, answer]) => ({ question, answer })), ...noSeo,
    });
    const data = {
      name: d.name, intro: d.intro, overview: json(d.overview), benefits: json(d.benefits), steps: json(d.steps), why: json(d.why),
      icon: d.icon, tint: d.tint, stage: d.stage, sortOrder: i, stageOrder: place.i, status: d.status,
      seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const row = await prisma.service.upsert({ where: { slug }, create: { slug, ...data }, update: data });
    await prisma.faq.deleteMany({ where: { serviceId: row.id } });
    await prisma.faq.createMany({ data: faqRows(j.faq).map(f => ({ ...f, scope: "SERVICE" as const, serviceId: row.id })) });
  }
  return SERVICES.length;
}

async function seedCountries() {
  for (const [i, [slug, name, code, lm, ink, region]] of COUNTRIES.entries()) {
    const j = read(countryJson, "countries", slug);
    const d = countrySchema.parse({
      slug, name, shortName: SHORT[slug] ?? name, city: CITY[slug], airportCode: code, region, ink, landmarkIndex: lm,
      tag: j.tag, overview: j.overview, helps: j.helps, visaName: j.visa.name, visaRequirements: j.visa.req,
      visaProcessingTime: j.visa.time ?? "", visaHelps: j.visa.helps, why: j.why,
      universities: j.unis.map(([n, description]) => ({ name: n, description })), careers: j.careers,
      status: "PUBLISHED", faqs: j.faq.map(([question, answer]) => ({ question, answer })), ...noSeo,
    });
    const data = {
      name: d.name, shortName: d.shortName, city: d.city, airportCode: d.airportCode, region: d.region, ink: d.ink, landmarkIndex: d.landmarkIndex,
      tag: d.tag, overview: json(d.overview), helps: json(d.helps), visaName: d.visaName, visaRequirements: json(d.visaRequirements),
      visaProcessingTime: d.visaProcessingTime, visaHelps: json(d.visaHelps), why: json(d.why), universities: json(d.universities),
      careers: json(d.careers), sortOrder: i, status: d.status, seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const row = await prisma.country.upsert({ where: { slug }, create: { slug, ...data }, update: data });
    await prisma.faq.deleteMany({ where: { countryId: row.id } });
    await prisma.faq.createMany({ data: faqRows(j.faq).map(f => ({ ...f, scope: "COUNTRY" as const, countryId: row.id })) });
  }
  return COUNTRIES.length;
}

async function seedGuides() {
  for (const [i, slug] of GUIDES.entries()) {
    const j = read(guideJson, "guides", slug);
    const d = guideSchema.parse({
      summary: j.summary, intro: j.intro, universities: j.unis, fees: j.fees, scholarships: j.schol, life: j.life, visa: j.visa,
      status: "PUBLISHED", faqs: j.faq.map(([question, answer]) => ({ question, answer })), ...noSeo,
    });
    const country = await prisma.country.findUniqueOrThrow({ where: { slug }, select: { id: true } });
    const data = {
      summary: d.summary, intro: json(d.intro), universities: json(d.universities), fees: json(d.fees), scholarships: json(d.scholarships),
      life: json(d.life), visa: json(d.visa), sortOrder: i, status: d.status, seoTitle: d.seoTitle, seoDescription: d.seoDescription,
    };
    const row = await prisma.studyGuide.upsert({ where: { countryId: country.id }, create: { countryId: country.id, ...data }, update: data });
    await prisma.faq.deleteMany({ where: { guideId: row.id } });
    await prisma.faq.createMany({ data: faqRows(j.faq).map(f => ({ ...f, scope: "GUIDE" as const, guideId: row.id })) });
  }
  return GUIDES.length;
}

async function seedBlog(authorId: string) {
  const cats = new Map<string, string>(), stages = new Map<string, string>();
  for (const [i, name] of POST_CATS.entries()) {
    const slug = slugify(name);
    const row = await prisma.blogCategory.upsert({ where: { slug }, create: { name, slug, sortOrder: i }, update: { name, sortOrder: i } });
    cats.set(name, row.id);
  }
  for (const [i, [name, description]] of POST_STAGES.entries()) {
    const row = await prisma.blogStage.upsert({ where: { name }, create: { name, description, sortOrder: i }, update: { description, sortOrder: i } });
    stages.set(name, row.id);
  }

  // POSTS is newest first; posts sharing a date keep that order through createdAt (newer createdAt = listed first)
  const base = Date.UTC(2026, 0, 1);
  let prev = Infinity;
  for (const [i, slug] of POSTS.entries()) {
    const j = read(postJson, "blog", slug), meta = POST_META[slug];
    if (!meta) throw new Error(`No colour and icon for post ${slug}`);
    const day = parsePostDate(j.date);
    if (day.getTime() > prev) throw new Error(`POSTS is not newest first at ${slug}`);
    prev = day.getTime();
    const categoryId = cats.get(j.cat), stageId = stages.get(j.stage);
    if (!categoryId || !stageId) throw new Error(`Post ${slug}: unknown category "${j.cat}" or stage "${j.stage}"`);
    const d = blogPostSchema.parse({
      slug, title: j.title, shortTitle: j.short, excerpt: j.excerpt, categoryId, stageId, publishedAt: day.toISOString().slice(0, 10),
      intro: j.intro,
      sections: j.sections.map(s => {
        const content: RichBlock[] = [...(s.p ?? []).map(para), ...(s.list ? [list(s.list, s.ordered === true)] : []), ...(s.after ?? []).map(para)];
        return { anchor: s.id, heading: s.h, body: { type: "doc", content } };
      }),
      takeaways: j.takeaways, related: j.related.map(([href, label]) => ({ href, label })),
      color: meta.color, icon: meta.icon, status: "PUBLISHED", ...noSeo,
    });
    const data = {
      title: d.title, shortTitle: d.shortTitle, excerpt: d.excerpt, categoryId, stageId, publishedAt: day,
      intro: json(d.intro), sections: json(d.sections), takeaways: json(d.takeaways), related: json(d.related),
      color: d.color, icon: d.icon, status: d.status, seoTitle: d.seoTitle, seoDescription: d.seoDescription,
      createdAt: new Date(base - i * 60_000),
    };
    await prisma.blogPost.upsert({ where: { slug }, create: { slug, authorId, ...data }, update: data });
  }
  return POSTS.length;
}

async function seedHomeFaqs() {
  const items = z.array(z.object({ question: z.string(), answer: z.string() })).parse(
    JSON.parse(fs.readFileSync(path.join(dir, "home-faqs.json"), "utf8")),
  );
  await prisma.faq.deleteMany({ where: { scope: "HOME" } });
  await prisma.faq.createMany({
    data: items.map((f, i) => {
      const d = homeFaqSchema.parse({ ...f, status: "PUBLISHED" });
      return { scope: "HOME" as const, question: d.question, answer: d.answer, status: d.status, sortOrder: i };
    }),
  });
  return items.length;
}

async function seedAdmin() {
  const env = z
    .object({
      SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email("SEED_ADMIN_EMAIL must be an email address")),
      SEED_ADMIN_PASSWORD: z.string().min(12, "SEED_ADMIN_PASSWORD must be at least 12 characters"),
      SEED_ADMIN_NAME: z.string().trim().min(1).default("Site admin"),
    })
    .parse(process.env);
  const found = await prisma.user.findUnique({ where: { email: env.SEED_ADMIN_EMAIL } });
  if (found) return { user: found, created: false };
  const user = await prisma.user.create({
    data: { email: env.SEED_ADMIN_EMAIL, name: env.SEED_ADMIN_NAME, role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12) },
  });
  return { user, created: true };
}

async function main() {
  const admin = await seedAdmin();
  const counts = {
    services: await seedServices(),
    countries: await seedCountries(),
    guides: await seedGuides(),
    posts: await seedBlog(admin.user.id),
    homeFaqs: await seedHomeFaqs(),
    faqsTotal: await prisma.faq.count(),
  };
  console.log(`Admin ${admin.user.email} ${admin.created ? "created" : "already existed (password unchanged)"}`);
  console.log("Seeded:", counts);
}

main()
  .catch(e => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
