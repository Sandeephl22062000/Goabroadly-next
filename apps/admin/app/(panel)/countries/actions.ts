"use server";
// Server actions for countries and their study guides.
import { z } from "zod";
import { countrySchema, guideSchema, reorderSchema, type CountryInput, type GuideInput } from "@ga/shared";
import { CACHE_TAGS } from "@ga/shared/constants";
import { diffOf, mutate, type ActionResult } from "@/lib/actions";
import { assertSameSet, idSchema, replaceFaqs, statusInput } from "@/lib/content";

// a guide's card and page show its country, and a country's page links to its guide: refresh both every time
const TAGS = [CACHE_TAGS.countries, CACHE_TAGS.guides, CACHE_TAGS.faqs];

const countryColumns = (d: z.output<typeof countrySchema>) => ({
  slug: d.slug, name: d.name, shortName: d.shortName, city: d.city, airportCode: d.airportCode, region: d.region, ink: d.ink,
  landmarkIndex: d.landmarkIndex, tag: d.tag, overview: d.overview, helps: d.helps, visaName: d.visaName, visaRequirements: d.visaRequirements,
  visaProcessingTime: d.visaProcessingTime, visaHelps: d.visaHelps, why: d.why, universities: d.universities, careers: d.careers,
  status: d.status, seoTitle: d.seoTitle, seoDescription: d.seoDescription, ogImageId: d.ogImageId,
});

export async function saveCountry(id: string | null, input: CountryInput): Promise<ActionResult<{ id: string }>> {
  return mutate({
    schema: countrySchema, input, tags: TAGS,
    run: async (d, { tx }) => {
      if (!id) {
        const last = await tx.country.aggregate({ _max: { sortOrder: true } });
        const row = await tx.country.create({ data: { ...countryColumns(d), sortOrder: (last._max.sortOrder ?? -1) + 1 } });
        await replaceFaqs(tx, "COUNTRY", { countryId: row.id }, d.faqs);
        return { data: { id: row.id }, message: `“${d.name}” created`, audit: { action: "create", entityType: "Country", entityId: row.id, summary: `Created country “${d.name}”` } };
      }
      const before = await tx.country.findUniqueOrThrow({ where: { id } });
      const after = await tx.country.update({ where: { id }, data: countryColumns(d) });
      const faqDiff = await replaceFaqs(tx, "COUNTRY", { countryId: id }, d.faqs);
      return { data: { id }, message: `“${d.name}” saved`, audit: { action: "update", entityType: "Country", entityId: id, summary: `Edited country “${d.name}”`, diff: { ...diffOf(before, after), ...faqDiff } } };
    },
  });
}

export async function setCountryStatus(input: z.input<typeof statusInput>): Promise<ActionResult> {
  return mutate({
    schema: statusInput, input, tags: TAGS,
    run: async ({ id, status }, { tx }) => {
      const c = await tx.country.update({ where: { id }, data: { status }, select: { name: true } });
      const on = status === "PUBLISHED";
      return { data: null, message: `“${c.name}” ${on ? "published" : "unpublished"}`, audit: { action: on ? "publish" : "unpublish", entityType: "Country", entityId: id, summary: `${on ? "Published" : "Unpublished"} country “${c.name}”` } };
    },
  });
}

export async function deleteCountry(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      // its study guide and all FAQs go with it (cascade)
      const c = await tx.country.delete({ where: { id }, select: { name: true, slug: true } });
      return { data: null, message: `“${c.name}” deleted`, audit: { action: "delete", entityType: "Country", entityId: id, summary: `Deleted country “${c.name}” (${c.slug}) and its study guide` } };
    },
  });
}

/** The order of countries in the menu, on /countries and on the departures board. */
export async function reorderCountries(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.country.findMany({ select: { id: true } })).map(c => c.id));
      await Promise.all(ids.map((cid, i) => tx.country.update({ where: { id: cid }, data: { sortOrder: i } })));
      return { data: null, message: "Order saved", audit: { action: "reorder", entityType: "Country", summary: "Reordered countries", diff: { order: ids } } };
    },
  });
}

// ── study guides ──

const guideInput = z.object({ countryId: z.string().min(1), guide: guideSchema });

export async function saveGuide(countryId: string, input: GuideInput): Promise<ActionResult> {
  return mutate({
    schema: guideInput, input: { countryId, guide: input }, tags: TAGS,
    run: async ({ countryId: cid, guide: d }, { tx }) => {
      const country = await tx.country.findUniqueOrThrow({ where: { id: cid }, select: { name: true } });
      const data = {
        summary: d.summary, intro: d.intro, universities: d.universities, fees: d.fees, scholarships: d.scholarships, life: d.life, visa: d.visa,
        status: d.status, seoTitle: d.seoTitle, seoDescription: d.seoDescription, ogImageId: d.ogImageId,
      };
      const before = await tx.studyGuide.findUnique({ where: { countryId: cid } });
      const sortOrder = before?.sortOrder ?? ((await tx.studyGuide.aggregate({ _max: { sortOrder: true } }))._max.sortOrder ?? -1) + 1;
      const after = await tx.studyGuide.upsert({ where: { countryId: cid }, create: { countryId: cid, sortOrder, ...data }, update: data });
      const faqDiff = await replaceFaqs(tx, "GUIDE", { guideId: after.id }, d.faqs);
      return {
        data: null, message: `${country.name} study guide saved`,
        audit: { action: before ? "update" : "create", entityType: "StudyGuide", entityId: after.id, summary: `${before ? "Edited" : "Created"} the ${country.name} study guide`, diff: before ? { ...diffOf(before, after), ...faqDiff } : undefined },
      };
    },
  });
}

export async function deleteGuide(input: { countryId: string }): Promise<ActionResult> {
  return mutate({
    schema: z.object({ countryId: z.string().min(1) }), input, tags: TAGS,
    run: async ({ countryId }, { tx }) => {
      const g = await tx.studyGuide.delete({ where: { countryId }, select: { id: true, country: { select: { name: true } } } });
      return { data: null, message: `${g.country.name} study guide deleted`, audit: { action: "delete", entityType: "StudyGuide", entityId: g.id, summary: `Deleted the ${g.country.name} study guide` } };
    },
  });
}

/** The order of guides on /study-abroad. */
export async function reorderGuides(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.studyGuide.findMany({ select: { id: true } })).map(g => g.id));
      await Promise.all(ids.map((gid, i) => tx.studyGuide.update({ where: { id: gid }, data: { sortOrder: i } })));
      return { data: null, message: "Guide order saved", audit: { action: "reorder", entityType: "StudyGuide", summary: "Reordered study guides", diff: { order: ids } } };
    },
  });
}
