import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { readReviewSummary, type ReviewSummary } from "@ga/shared/google-reviews";
import { SETTING_KEYS } from "@ga/shared/settings";
import type { Review } from "@/data/reviews";
import { prisma } from "../server/db";
import { cached } from "./cache";

/** How many reviews the wall shows, newest first. */
const WALL_MAX = 24;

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
