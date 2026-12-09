// Zod schemas for every content row: the Json list columns, and the whole editable shape of each collection
// (used by the admin forms on the client, the admin server actions, and the web data layer when it reads rows).
import { z } from "zod";
import { richDocSchema } from "./richtext";
import { ICON_NAMES } from "./icons";

// ── building blocks ──
const line = (max = 600) => z.string().trim().min(1, "Required").max(max);
export const stringListSchema = (max = 600) => z.array(line(max));
export const titledItemSchema = z.object({ title: line(160), text: line(600) });
export type TitledItem = z.infer<typeof titledItemSchema>;
export const stepItemSchema = z.object({ title: line(160), text: line(600), chips: z.array(line(60)) });
export type StepItem = z.infer<typeof stepItemSchema>;
export const universitySchema = z.object({ name: line(160), description: line(300) });
export type University = z.infer<typeof universitySchema>;
export const relatedLinkSchema = z.object({
  href: z.string().trim().min(1).max(300).regex(/^\/(?!\/)/, "Use a link on this site, starting with /"),
  label: line(120),
});
export type RelatedLink = z.infer<typeof relatedLinkSchema>;

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Required")
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and single hyphens only");
export const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A colour like #2F6BFF");
export const iconSchema = z.enum(ICON_NAMES);
export const publishStatusSchema = z.enum(["DRAFT", "PUBLISHED"]);
export const regionSchema = z.enum(["EUROPE", "AMERICAS", "APAC", "MIDEAST"]);
export const serviceStageSchema = z.enum(["PLAN", "APPLY", "VISA", "LAND"]);
export const faqScopeSchema = z.enum(["HOME", "SERVICE", "COUNTRY", "GUIDE"]);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform(v => (v === "" ? null : v))
    .nullable();

export const seoSchema = z.object({
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  ogImageId: z.string().min(1).nullable(),
});

// ── FAQs (edited inline on each service, country and guide; the home list has its own screen) ──
export const faqItemSchema = z.object({
  id: z.string().optional(),
  question: line(300),
  answer: line(2000),
});
export type FaqItem = z.infer<typeof faqItemSchema>;

export const homeFaqSchema = z.object({
  question: line(300),
  answer: line(2000),
  status: publishStatusSchema,
});

// ── services ──
export const serviceSchema = z
  .object({
    slug: slugSchema,
    name: line(120),
    intro: line(600),
    overview: stringListSchema(1200).min(1, "Add at least one paragraph"),
    benefits: z.array(titledItemSchema).min(1, "Add at least one benefit"),
    steps: z.array(stepItemSchema).min(1, "Add at least one step"),
    why: z.array(titledItemSchema).min(1, "Add at least one reason"),
    icon: iconSchema,
    tint: colorSchema,
    stage: serviceStageSchema,
    status: publishStatusSchema,
    faqs: z.array(faqItemSchema),
  })
  .extend(seoSchema.shape);
export type ServiceInput = z.input<typeof serviceSchema>;
export type ServiceData = z.output<typeof serviceSchema>;

// ── countries ──
export const countrySchema = z
  .object({
    slug: slugSchema,
    name: line(80),
    shortName: line(40),
    city: line(60),
    airportCode: z.string().trim().regex(/^[A-Z]{3}$/, "Three capital letters, like LHR"),
    region: regionSchema,
    ink: colorSchema,
    landmarkIndex: z.number().int().min(-1).max(9),
    tag: line(300),
    overview: stringListSchema(1200).min(1, "Add at least one paragraph"),
    helps: stringListSchema(),
    visaName: line(160),
    visaRequirements: stringListSchema().min(1, "Add at least one requirement"),
    visaProcessingTime: optionalText(160),
    visaHelps: stringListSchema(),
    why: stringListSchema(),
    universities: z.array(universitySchema),
    careers: stringListSchema(),
    status: publishStatusSchema,
    faqs: z.array(faqItemSchema),
  })
  .extend(seoSchema.shape);
export type CountryInput = z.input<typeof countrySchema>;
export type CountryData = z.output<typeof countrySchema>;

// ── study guides (one per country, optional) ──
export const guideSchema = z
  .object({
    summary: line(300),
    intro: stringListSchema(1200).min(1, "Add at least one paragraph"),
    universities: stringListSchema(160),
    fees: stringListSchema(),
    scholarships: stringListSchema(),
    life: stringListSchema(),
    visa: stringListSchema(),
    status: publishStatusSchema,
    faqs: z.array(faqItemSchema),
  })
  .extend(seoSchema.shape);
export type GuideInput = z.input<typeof guideSchema>;
export type GuideData = z.output<typeof guideSchema>;

// ── blog ──
export const blogSectionSchema = z.object({
  anchor: slugSchema,
  heading: line(200),
  body: richDocSchema,
});
export type BlogSection = z.infer<typeof blogSectionSchema>;

export const blogPostSchema = z
  .object({
    slug: slugSchema,
    title: line(200),
    shortTitle: line(60),
    excerpt: line(400),
    categoryId: z.string().min(1, "Choose a category"),
    stageId: z.string().min(1, "Choose a stage"),
    publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    intro: stringListSchema(2000).min(1, "Add at least one paragraph"),
    sections: z
      .array(blogSectionSchema)
      .min(1, "Add at least one section")
      .refine(s => new Set(s.map(x => x.anchor)).size === s.length, "Each section needs its own anchor"),
    takeaways: stringListSchema(),
    related: z.array(relatedLinkSchema),
    color: colorSchema,
    icon: iconSchema,
    status: publishStatusSchema,
  })
  .extend(seoSchema.shape);
export type BlogPostInput = z.input<typeof blogPostSchema>;
export type BlogPostData = z.output<typeof blogPostSchema>;

export const blogCategorySchema = z.object({ name: line(60), slug: slugSchema });
export const blogStageSchema = z.object({ name: line(40), description: line(160) });

// ── reorder (every sortable list) ──
export const reorderSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) });
