"use server";
// Server actions for services. Every one goes through mutate(): auth, Zod, transaction + audit log, site refresh.
import { type z } from "zod";
import { reorderSchema, serviceSchema, serviceStageSchema, type ServiceInput } from "@ga/shared";
import { CACHE_TAGS } from "@ga/shared/constants";
import { diffOf, mutate, type ActionResult } from "@/lib/actions";
import { assertSameSet, idSchema, replaceFaqs, statusInput } from "@/lib/content";

const TAGS = [CACHE_TAGS.services, CACHE_TAGS.faqs];
const columns = (d: z.output<typeof serviceSchema>) => ({
  slug: d.slug, name: d.name, intro: d.intro, overview: d.overview, benefits: d.benefits, steps: d.steps, why: d.why,
  icon: d.icon, tint: d.tint, stage: d.stage, status: d.status,
});

export async function saveService(id: string | null, input: ServiceInput): Promise<ActionResult<{ id: string }>> {
  return mutate({
    schema: serviceSchema, input, tags: TAGS,
    run: async (d, { tx }) => {
      if (!id) {
        // new services go last in the menu and last in their stage
        const [last, lastInStage] = await Promise.all([
          tx.service.aggregate({ _max: { sortOrder: true } }),
          tx.service.aggregate({ where: { stage: d.stage }, _max: { stageOrder: true } }),
        ]);
        const row = await tx.service.create({ data: { ...columns(d), sortOrder: (last._max.sortOrder ?? -1) + 1, stageOrder: (lastInStage._max.stageOrder ?? -1) + 1 } });
        await replaceFaqs(tx, "SERVICE", { serviceId: row.id }, d.faqs);
        return { data: { id: row.id }, message: `“${d.name}” created`, audit: { action: "create", entityType: "Service", entityId: row.id, summary: `Created service “${d.name}”` } };
      }
      const before = await tx.service.findUniqueOrThrow({ where: { id } });
      // moving to another stage puts it at the end of that stage
      const stageOrder = before.stage === d.stage ? before.stageOrder
        : ((await tx.service.aggregate({ where: { stage: d.stage }, _max: { stageOrder: true } }))._max.stageOrder ?? -1) + 1;
      const after = await tx.service.update({ where: { id }, data: { ...columns(d), stageOrder } });
      const faqDiff = await replaceFaqs(tx, "SERVICE", { serviceId: id }, d.faqs);
      return {
        data: { id }, message: `“${d.name}” saved`,
        audit: { action: "update", entityType: "Service", entityId: id, summary: `Edited service “${d.name}”`, diff: { ...diffOf(before, after), ...faqDiff } },
      };
    },
  });
}

export async function setServiceStatus(input: z.input<typeof statusInput>): Promise<ActionResult> {
  return mutate({
    schema: statusInput, input, tags: TAGS,
    run: async ({ id, status }, { tx }) => {
      const s = await tx.service.update({ where: { id }, data: { status }, select: { name: true } });
      const published = status === "PUBLISHED";
      return { data: null, message: `“${s.name}” ${published ? "published" : "unpublished"}`, audit: { action: published ? "publish" : "unpublish", entityType: "Service", entityId: id, summary: `${published ? "Published" : "Unpublished"} service “${s.name}”` } };
    },
  });
}

export async function deleteService(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      const s = await tx.service.delete({ where: { id }, select: { name: true, slug: true } });
      return { data: null, message: `“${s.name}” deleted`, audit: { action: "delete", entityType: "Service", entityId: id, summary: `Deleted service “${s.name}” (${s.slug})` } };
    },
  });
}

/** The order of services in the header menu and footer. */
export async function reorderServices(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.service.findMany({ select: { id: true } })).map(s => s.id));
      await Promise.all(ids.map((sid, i) => tx.service.update({ where: { id: sid }, data: { sortOrder: i } })));
      return { data: null, message: "Menu order saved", audit: { action: "reorder", entityType: "Service", summary: "Reordered services (menu order)", diff: { order: ids } } };
    },
  });
}

const stageReorder = reorderSchema.extend({ stage: serviceStageSchema });

/** The order of services inside one journey stage on /services. */
export async function reorderServiceStage(input: z.input<typeof stageReorder>): Promise<ActionResult> {
  return mutate({
    schema: stageReorder, input, tags: TAGS,
    run: async ({ ids, stage }, { tx }) => {
      assertSameSet(ids, (await tx.service.findMany({ where: { stage }, select: { id: true } })).map(s => s.id));
      await Promise.all(ids.map((sid, i) => tx.service.update({ where: { id: sid }, data: { stageOrder: i } })));
      return { data: null, message: "Journey order saved", audit: { action: "reorder", entityType: "Service", summary: `Reordered services in the ${stage.toLowerCase()} stage`, diff: { stage, order: ids } } };
    },
  });
}
