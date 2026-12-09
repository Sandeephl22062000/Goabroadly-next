"use server";
// Server actions for blog posts, their topics (categories) and the reading-path stages.
import { z } from "zod";
import { blogCategorySchema, blogPostSchema, blogStageSchema, reorderSchema, type BlogPostInput, type RichDoc } from "@ga/shared";
import { CACHE_TAGS, dayToDate } from "@ga/shared/constants";
import { ActionError, asJson, diffOf, mutate, type ActionResult } from "@/lib/actions";
import { assertSameSet, idSchema, statusInput } from "@/lib/content";

const TAGS = [CACHE_TAGS.blog];

// empty paragraphs (an editor leaves them behind) would show as blank lines on the site
const tidy = (doc: RichDoc): RichDoc => ({ ...doc, content: doc.content.filter(b => b.type !== "paragraph" || (b.content?.length ?? 0) > 0) });

export async function savePost(id: string | null, input: BlogPostInput): Promise<ActionResult<{ id: string }>> {
  return mutate({
    schema: blogPostSchema, input, tags: TAGS,
    run: async (d, { tx, user }) => {
      const data = {
        slug: d.slug, title: d.title, shortTitle: d.shortTitle, excerpt: d.excerpt, categoryId: d.categoryId, stageId: d.stageId,
        publishedAt: dayToDate(d.publishedAt), intro: d.intro, sections: asJson(d.sections.map(s => ({ ...s, body: tidy(s.body) }))),
        takeaways: d.takeaways, related: d.related, color: d.color, icon: d.icon, status: d.status,
        seoTitle: d.seoTitle, seoDescription: d.seoDescription, ogImageId: d.ogImageId,
      };
      if (!id) {
        const row = await tx.blogPost.create({ data: { ...data, authorId: user.id } });
        return { data: { id: row.id }, message: `“${d.title}” created`, audit: { action: "create", entityType: "BlogPost", entityId: row.id, summary: `Created post “${d.title}”` } };
      }
      const before = await tx.blogPost.findUniqueOrThrow({ where: { id } });
      const after = await tx.blogPost.update({ where: { id }, data });
      return { data: { id }, message: `“${d.title}” saved`, audit: { action: "update", entityType: "BlogPost", entityId: id, summary: `Edited post “${d.title}”`, diff: diffOf(before, after) } };
    },
  });
}

export async function setPostStatus(input: z.input<typeof statusInput>): Promise<ActionResult> {
  return mutate({
    schema: statusInput, input, tags: TAGS,
    run: async ({ id, status }, { tx }) => {
      const p = await tx.blogPost.update({ where: { id }, data: { status }, select: { title: true } });
      const on = status === "PUBLISHED";
      return { data: null, message: `“${p.title}” ${on ? "published" : "unpublished"}`, audit: { action: on ? "publish" : "unpublish", entityType: "BlogPost", entityId: id, summary: `${on ? "Published" : "Unpublished"} post “${p.title}”` } };
    },
  });
}

export async function deletePost(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      const p = await tx.blogPost.delete({ where: { id }, select: { title: true, slug: true } });
      return { data: null, message: `“${p.title}” deleted`, audit: { action: "delete", entityType: "BlogPost", entityId: id, summary: `Deleted post “${p.title}” (${p.slug})` } };
    },
  });
}

// ── topics (categories) ──

const categoryInput = blogCategorySchema.extend({ id: z.string().min(1).nullable() });

export async function saveCategory(input: z.input<typeof categoryInput>): Promise<ActionResult> {
  return mutate({
    schema: categoryInput, input, tags: TAGS,
    run: async ({ id, name, slug }, { tx }) => {
      if (!id) {
        const last = await tx.blogCategory.aggregate({ _max: { sortOrder: true } });
        const row = await tx.blogCategory.create({ data: { name, slug, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
        return { data: null, message: `Topic “${name}” added`, audit: { action: "create", entityType: "BlogCategory", entityId: row.id, summary: `Added blog topic “${name}”` } };
      }
      const before = await tx.blogCategory.findUniqueOrThrow({ where: { id } });
      const after = await tx.blogCategory.update({ where: { id }, data: { name, slug } });
      return { data: null, message: `Topic “${name}” saved`, audit: { action: "update", entityType: "BlogCategory", entityId: id, summary: `Edited blog topic “${name}”`, diff: diffOf(before, after) } };
    },
  });
}

export async function deleteCategory(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      const used = await tx.blogPost.count({ where: { categoryId: id } });
      if (used) throw new ActionError(`${used} post${used === 1 ? " uses" : "s use"} this topic. Move them to another topic first.`);
      const c = await tx.blogCategory.delete({ where: { id }, select: { name: true } });
      return { data: null, message: `Topic “${c.name}” deleted`, audit: { action: "delete", entityType: "BlogCategory", entityId: id, summary: `Deleted blog topic “${c.name}”` } };
    },
  });
}

export async function reorderCategories(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.blogCategory.findMany({ select: { id: true } })).map(c => c.id));
      await Promise.all(ids.map((cid, i) => tx.blogCategory.update({ where: { id: cid }, data: { sortOrder: i } })));
      return { data: null, message: "Topic order saved", audit: { action: "reorder", entityType: "BlogCategory", summary: "Reordered blog topics", diff: { order: ids } } };
    },
  });
}

// ── reading-path stages ──

const stageInput = blogStageSchema.extend({ id: z.string().min(1).nullable() });

export async function saveStage(input: z.input<typeof stageInput>): Promise<ActionResult> {
  return mutate({
    schema: stageInput, input, tags: TAGS,
    run: async ({ id, name, description }, { tx }) => {
      if (!id) {
        const last = await tx.blogStage.aggregate({ _max: { sortOrder: true } });
        const row = await tx.blogStage.create({ data: { name, description, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
        return { data: null, message: `Stage “${name}” added`, audit: { action: "create", entityType: "BlogStage", entityId: row.id, summary: `Added reading-path stage “${name}”` } };
      }
      const before = await tx.blogStage.findUniqueOrThrow({ where: { id } });
      const after = await tx.blogStage.update({ where: { id }, data: { name, description } });
      return { data: null, message: `Stage “${name}” saved`, audit: { action: "update", entityType: "BlogStage", entityId: id, summary: `Edited reading-path stage “${name}”`, diff: diffOf(before, after) } };
    },
  });
}

export async function deleteStage(input: z.input<typeof idSchema>): Promise<ActionResult> {
  return mutate({
    schema: idSchema, input, tags: TAGS,
    run: async ({ id }, { tx }) => {
      const used = await tx.blogPost.count({ where: { stageId: id } });
      if (used) throw new ActionError(`${used} post${used === 1 ? " is" : "s are"} in this stage. Move them to another stage first.`);
      const s = await tx.blogStage.delete({ where: { id }, select: { name: true } });
      return { data: null, message: `Stage “${s.name}” deleted`, audit: { action: "delete", entityType: "BlogStage", entityId: id, summary: `Deleted reading-path stage “${s.name}”` } };
    },
  });
}

export async function reorderStages(input: z.input<typeof reorderSchema>): Promise<ActionResult> {
  return mutate({
    schema: reorderSchema, input, tags: TAGS,
    run: async ({ ids }, { tx }) => {
      assertSameSet(ids, (await tx.blogStage.findMany({ select: { id: true } })).map(s => s.id));
      await Promise.all(ids.map((sid, i) => tx.blogStage.update({ where: { id: sid }, data: { sortOrder: i } })));
      return { data: null, message: "Stage order saved", audit: { action: "reorder", entityType: "BlogStage", summary: "Reordered reading-path stages", diff: { order: ids } } };
    },
  });
}
