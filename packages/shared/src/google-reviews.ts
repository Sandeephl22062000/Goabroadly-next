// Reviews from the business's Google profile, read through the Google Business Profile API by the admin (Google
// reviews screen, apps/admin/lib/google/) and stored in the GoogleReview table; the site shows the visible ones on
// /student-reviews. This file holds what both apps share: turning Google's review objects into our rows, and the
// profile summary (average rating, review count, links) stored as one setting (SETTING_KEYS.googleReviews).
import { z } from "zod";

// ── Google's review object (Business Profile API v4, accounts.locations.reviews), only the fields we use ──
export const googleReviewSchema = z.object({
  // "accounts/{a}/locations/{l}/reviews/{reviewId}"
  name: z.string(),
  reviewId: z.string().min(1),
  reviewer: z.object({ displayName: z.string().optional(), profilePhotoUrl: z.string().optional(), isAnonymous: z.boolean().optional() }).default({}),
  starRating: z.enum(["STAR_RATING_UNSPECIFIED", "ONE", "TWO", "THREE", "FOUR", "FIVE"]),
  comment: z.string().optional(),
  createTime: z.string(),
  updateTime: z.string(),
  reviewReply: z.object({ comment: z.string(), updateTime: z.string().optional() }).optional(),
});
export type GoogleApiReview = z.infer<typeof googleReviewSchema>;

// one page of accounts.locations.reviews.list
export const googleReviewPageSchema = z.object({
  reviews: z.array(z.unknown()).default([]),
  averageRating: z.number().optional(),
  totalReviewCount: z.number().int().optional(),
  nextPageToken: z.string().optional(),
});

const STARS = { STAR_RATING_UNSPECIFIED: 0, ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 } as const;

/**
 * The review as the reviewer wrote it. Google adds machine translations to the comment: either
 * "original\n\n(Translated by Google)\ntranslation" or "(Translated by Google) translation\n\n(Original)\noriginal".
 */
export function originalComment(comment: string | undefined): string {
  const c = (comment ?? "").trim();
  const orig = c.indexOf("(Original)");
  if (orig >= 0) return c.slice(orig + "(Original)".length).trim();
  const tr = c.indexOf("(Translated by Google)");
  if (tr > 0) return c.slice(0, tr).trim();
  if (tr === 0) return c.slice("(Translated by Google)".length).trim();
  return c;
}

// only Google's own photo hosts, over https (the photo is shown as is, never fetched by the server)
const PHOTO_HOST = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|ggpht\.com)\//i;

/** The row we keep for one of Google's reviews (null when it can't be read, e.g. no star rating). */
export type ReviewRow = {
  googleId: string;
  authorName: string;
  authorPhoto: string | null;
  rating: number;
  comment: string;
  reply: string | null;
  replyAt: Date | null;
  postedAt: Date;
  editedAt: Date;
};

export function toReviewRow(raw: unknown): ReviewRow | null {
  const r = googleReviewSchema.safeParse(raw);
  if (!r.success) return null;
  const g = r.data, rating = STARS[g.starRating];
  const posted = new Date(g.createTime), edited = new Date(g.updateTime);
  if (!rating || Number.isNaN(posted.getTime())) return null;
  const photo = g.reviewer.profilePhotoUrl ?? "";
  return {
    googleId: g.reviewId,
    authorName: (g.reviewer.isAnonymous ? "" : g.reviewer.displayName?.trim()) || "A Google user",
    authorPhoto: !g.reviewer.isAnonymous && PHOTO_HOST.test(photo) ? photo : null,
    rating,
    comment: originalComment(g.comment).slice(0, 4000),
    reply: g.reviewReply?.comment.trim() || null,
    replyAt: g.reviewReply?.updateTime ? new Date(g.reviewReply.updateTime) : null,
    postedAt: posted,
    editedAt: Number.isNaN(edited.getTime()) ? posted : edited,
  };
}

// ── the profile summary, refreshed by each sync and read by the site ──
export const reviewSummarySchema = z.object({
  // as Google reports them for the whole profile (not only the reviews shown)
  averageRating: z.number().min(0).max(5),
  totalReviewCount: z.number().int().min(0),
  // the profile on Google Maps, and Google's "write a review" page for it (from the location's metadata)
  profileUrl: z.url().nullable(),
  writeReviewUrl: z.url().nullable(),
  // the location's name on Google, e.g. "GoAbroadly"
  title: z.string(),
  syncedAt: z.iso.datetime(),
});
export type ReviewSummary = z.infer<typeof reviewSummarySchema>;

/** The stored summary, or null when no sync has finished yet. */
export function readReviewSummary(value: unknown): ReviewSummary | null {
  const r = reviewSummarySchema.safeParse(value);
  return r.success ? r.data : null;
}

/** "4.86" → "4.9" (one decimal, as Google shows it). */
export const formatRating = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);

// ── replies posted from the admin ──
export const replySchema = z.object({
  id: z.string().min(1),
  comment: z.string().trim().min(1, "Please write a reply").max(4000, "Google allows at most 4,000 characters"),
});
