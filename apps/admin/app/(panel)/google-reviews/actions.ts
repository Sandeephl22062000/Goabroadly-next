"use server";
// The Google reviews screen. Google is called first (outside any database transaction), then the change is saved
// through mutate() with its audit-log entry, and the site's /student-reviews is refreshed (cache tag "reviews").
import { z } from "zod";
import { CACHE_TAGS } from "@ga/shared/constants";
import { replySchema } from "@ga/shared/google-reviews";
import { SETTING_KEYS } from "@ga/shared/settings";
import { ActionError, mutate, toFailure, type ActionResult } from "@/lib/actions";
import { prisma } from "@/lib/db";
import { deleteReply, GoogleError, listLocations, putReply, revoke } from "@/lib/google/api";
import { connectionForAudit, deleteConnection, openToken, readConnection, writeConnection } from "@/lib/google/connection";
import { applyReviews, connected, fetchReviews, noteSyncError, signedIn, type SyncCounts } from "@/lib/google/sync";
import { assertUser } from "@/lib/session";

const tags = [CACHE_TAGS.reviews] as const;
const none = z.object({});

// a Google failure as a message for the form (anything else is handled like any other action failure)
const googleFailure = (err: unknown) => (err instanceof GoogleError ? { ok: false as const, error: err.message } : toFailure(err));

export async function syncNow(): Promise<ActionResult<SyncCounts>> {
  let fetched;
  try {
    await assertUser();
    fetched = await fetchReviews();
  } catch (err) {
    return err instanceof GoogleError ? { ok: false, error: await noteSyncError(err) } : toFailure(err);
  }
  return mutate({
    schema: none, input: {}, tags, timeout: 60_000,
    run: async (_, { tx }) => {
      const { counts, audit } = await applyReviews(tx, fetched);
      const parts = [`${counts.total} review${counts.total === 1 ? "" : "s"}`, `${counts.added} new`, ...(counts.removed ? [`${counts.removed} removed`] : [])];
      return { data: counts, audit, message: `Synced from Google: ${parts.join(", ")}` };
    },
  });
}

const hiddenSchema = z.object({ id: z.string().min(1), hidden: z.boolean() });

export async function setReviewHidden(input: z.input<typeof hiddenSchema>): Promise<ActionResult> {
  return mutate({
    schema: hiddenSchema, input, tags,
    run: async ({ id, hidden }, { tx }) => {
      const r = await tx.googleReview.update({ where: { id }, data: { hidden }, select: { authorName: true } });
      return {
        data: null, message: hidden ? "Hidden from the website" : "Shown on the website",
        audit: { action: hidden ? "hide" : "show", entityType: "GoogleReview", entityId: id, summary: `${hidden ? "Hid" : "Showed"} ${r.authorName}'s Google review on the website` },
      };
    },
  });
}

/** Posts (or changes) the business's public reply on Google, then keeps a copy here. */
export async function saveReply(input: z.input<typeof replySchema>): Promise<ActionResult> {
  try {
    await assertUser();
    const { id, comment } = replySchema.parse(input);
    const review = await prisma.googleReview.findUnique({ where: { id }, select: { googleId: true } });
    if (!review) throw new ActionError("This review is no longer on Google.");
    const { conn, token } = await signedIn();
    await putReply(token, conn.account, conn.location, review.googleId, comment);
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Please write a reply" };
    return googleFailure(err);
  }
  return mutate({
    schema: replySchema, input, tags,
    run: async ({ id, comment }, { tx }) => {
      const r = await tx.googleReview.update({ where: { id }, data: { reply: comment, replyAt: new Date() }, select: { authorName: true } });
      return { data: null, message: "Reply posted on Google", audit: { action: "reply", entityType: "GoogleReview", entityId: id, summary: `Replied on Google to ${r.authorName}'s review`, diff: { reply: comment } } };
    },
  });
}

const idSchema = z.object({ id: z.string().min(1) });

export async function removeReply(input: z.input<typeof idSchema>): Promise<ActionResult> {
  try {
    await assertUser();
    const review = await prisma.googleReview.findUnique({ where: { id: idSchema.parse(input).id }, select: { googleId: true } });
    if (!review) throw new ActionError("This review is no longer on Google.");
    const { conn, token } = await signedIn();
    await deleteReply(token, conn.account, conn.location, review.googleId);
  } catch (err) {
    return googleFailure(err);
  }
  return mutate({
    schema: idSchema, input, tags,
    run: async ({ id }, { tx }) => {
      const r = await tx.googleReview.update({ where: { id }, data: { reply: null, replyAt: null }, select: { authorName: true } });
      return { data: null, message: "Reply removed from Google", audit: { action: "reply-delete", entityType: "GoogleReview", entityId: id, summary: `Removed the reply to ${r.authorName}'s Google review` } };
    },
  });
}

const locationSchema = z.object({ account: z.string().regex(/^accounts\/[^/]+$/), location: z.string().regex(/^locations\/[^/]+$/) });

export async function chooseLocation(input: z.input<typeof locationSchema>): Promise<ActionResult> {
  let title: string;
  try {
    await assertUser("SUPER_ADMIN");
    const { account, location } = locationSchema.parse(input);
    const { token } = await connected();
    const loc = (await listLocations(token, account)).find(l => l.name === location);   // only one this account manages
    if (!loc) throw new ActionError("That location isn't managed by this Google account.");
    title = loc.title;
  } catch (err) {
    return googleFailure(err);
  }
  return mutate({
    role: "SUPER_ADMIN", schema: locationSchema, input, tags,
    run: async ({ account, location }, { tx }) => {
      const before = await readConnection(tx);
      if (!before) throw new ActionError("No Google account is connected.");
      const after = { ...before, account, location, locationTitle: title, lastError: null };
      await writeConnection(tx, after);
      return {
        data: null, message: `Reading reviews from ${title}`,
        audit: { action: "update", entityType: "Setting", entityId: "googleConnection", summary: `Chose the Google location ${title} for reviews`, diff: { before: connectionForAudit(before), after: connectionForAudit(after) } },
      };
    },
  });
}

/** Removes the link to Google (and signs this app out there). The reviews already copied stay until removed. */
export async function disconnectGoogle(): Promise<ActionResult> {
  try {
    await assertUser("SUPER_ADMIN");
    const conn = await readConnection();
    const refresh = conn && openToken(conn.token);
    if (refresh) await revoke(refresh);
  } catch (err) {
    return toFailure(err);
  }
  return mutate({
    role: "SUPER_ADMIN", schema: none, input: {}, tags,
    run: async (_, { tx }) => {
      const before = await readConnection(tx);
      await deleteConnection(tx);
      return { data: null, message: "Google account disconnected", audit: { action: "disconnect", entityType: "Setting", entityId: "googleConnection", summary: "Disconnected the Google account used for reviews", diff: { before: connectionForAudit(before) } } };
    },
  });
}

/** Deletes every copied review and the rating summary (e.g. after disconnecting for good). */
export async function clearReviews(): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: none, input: {}, tags,
    run: async (_, { tx }) => {
      const n = (await tx.googleReview.deleteMany({})).count;
      await tx.setting.deleteMany({ where: { key: SETTING_KEYS.googleReviews } });
      return { data: null, message: `Removed ${n} copied review${n === 1 ? "" : "s"}`, audit: { action: "delete", entityType: "GoogleReview", summary: `Removed all ${n} copied Google reviews from the website` } };
    },
  });
}
