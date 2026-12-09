"use server";
// Server actions for the media library. (Uploads go through app/api/media/route.ts.)
import { z } from "zod";
import { deleteStored } from "@ga/db/storage";
import { CACHE_TAGS } from "@ga/shared/constants";
import { ActionError, mutate, type ActionResult } from "@/lib/actions";
import { prisma } from "@/lib/db";
import { selectMedia, toMediaItem, type MediaItem } from "@/lib/media";
import { assertUser } from "@/lib/session";

export type { MediaItem };

/** The whole library, newest first. */
export async function listMedia(): Promise<MediaItem[]> {
  await assertUser();
  const rows = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, select: selectMedia });
  return Promise.all(rows.map(toMediaItem));
}

const altSchema = z.object({ id: z.string().min(1), alt: z.string().trim().max(300, "Keep it under 300 characters") });

export async function updateMediaAlt(input: z.input<typeof altSchema>): Promise<ActionResult> {
  return mutate({
    schema: altSchema, input,
    // the alt text is part of the pages' share-image tags
    tags: [CACHE_TAGS.countries, CACHE_TAGS.guides, CACHE_TAGS.blog],
    run: async ({ id, alt }, { tx }) => {
      const before = await tx.media.findUniqueOrThrow({ where: { id }, select: { alt: true, originalName: true } });
      await tx.media.update({ where: { id }, data: { alt } });
      return { data: null, message: "Alt text saved", audit: { action: "update", entityType: "Media", entityId: id, summary: `Alt text of ${before.originalName}`, diff: { alt: [before.alt, alt] } } };
    },
  });
}

export async function deleteMedia(input: { id: string }): Promise<ActionResult> {
  let path = "";
  const r = await mutate({
    schema: z.object({ id: z.string().min(1) }), input, tags: [],
    run: async ({ id }, { tx }) => {
      const m = await tx.media.findUniqueOrThrow({ where: { id }, select: selectMedia });
      const uses = m._count.countries + m._count.guides + m._count.posts;
      if (uses > 0) throw new ActionError(`This image is used as the share image of ${uses} page${uses === 1 ? "" : "s"}. Remove it there first.`);
      await tx.media.delete({ where: { id } });
      path = m.path;
      return { data: null, message: "Image deleted", audit: { action: "delete", entityType: "Media", entityId: id, summary: `Deleted ${m.originalName}` } };
    },
  });
  // the file goes only after the row is gone
  if (r.ok && path) await deleteStored(path).catch(err => console.error("[media] could not delete the file", path, err));
  return r;
}
