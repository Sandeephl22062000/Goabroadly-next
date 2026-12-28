import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { formatRating, readReviewSummary, type ReviewSummary } from "@ga/shared/google-reviews";
import { SETTING_KEYS } from "@ga/shared/settings";
import type { Review } from "@/data/reviews";
import { prisma } from "../server/db";
import { cached } from "./cache";

/** How many reviews the wall shows, newest first. The rating and count everywhere are still the whole profile's. */
export const WALL_MAX = 20;

/**
 * The Google reviews for /student-reviews: the ones shown in the admin (not hidden) that have a written comment, and
 * the profile's rating and review count as Google reports them. `summary` is null until the first sync.
 */
export const getGoogleReviews = cached(
  async (): Promise<{ summary: ReviewSummary | null; reviews: Review[] }> => {
    const [row, list] = await Promise.all([
      prisma.setting.findUnique({ where: { key: SETTING_KEYS.googleReviews }, select: { value: true } }),
      prisma.googleReview.findMany({
        where: { hidden: false, comment: { not: "" } }, orderBy: { postedAt: "desc" }, take: WALL_MAX,
        select: { id: true, authorName: true, authorPhoto: true, rating: true, comment: true, reply: true, postedAt: true },
      }),
    ]);
    const summary = readReviewSummary(row?.value);
    return {
      summary,
      reviews: list.map(r => ({
        id: r.id, name: r.authorName, photo: r.authorPhoto, quote: r.comment, rating: r.rating,
        date: r.postedAt.toISOString(), reply: r.reply, url: summary?.profileUrl ?? null,
      })),
    };
  },
  "reviews:google",
  [CACHE_TAGS.reviews],
);

/**
 * The profile's rating and review count as Google reports them (for every review on the profile, not only the ones
 * the wall shows), for the footer, the heroes and the stats. Null until the first sync, or while the profile has no
 * reviews: then the site shows no rating at all, never a made-up one.
 */
export const getReviewSummary = cached(
  async (): Promise<ReviewSummary | null> => {
    const row = await prisma.setting.findUnique({ where: { key: SETTING_KEYS.googleReviews }, select: { value: true } });
    const summary = readReviewSummary(row?.value);
    return summary && summary.totalReviewCount > 0 ? summary : null;
  },
  "reviews:summary",
  [CACHE_TAGS.reviews],
);

/** The rating as the stat blocks show it: [value, suffix, label]. Empty without a summary. */
export const ratingStats = (summary: ReviewSummary | null, withCount = false): string[][] => !summary ? [] : [
  [formatRating(summary.averageRating), "/5", "Google rating"],
  ...(withCount ? [[String(summary.totalReviewCount), "", "Google reviews"]] : []),
];

/** "4.8 from 40 Google reviews" (or "1 Google review"). */
export const ratingLine = (summary: ReviewSummary): string =>
  `${formatRating(summary.averageRating)} from ${summary.totalReviewCount.toLocaleString("en-IN")} Google review${summary.totalReviewCount === 1 ? "" : "s"}`;
