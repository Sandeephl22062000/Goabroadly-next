import { describe, expect, it } from "vitest";
import { formatRating, originalComment, readReviewSummary, replySchema, toReviewRow } from "./google-reviews";

// shaped like Google's accounts.locations.reviews.list response
const review = (over: Record<string, unknown> = {}) => ({
  name: "accounts/1/locations/2/reviews/abc",
  reviewId: "abc",
  reviewer: { displayName: "Priya Shah", profilePhotoUrl: "https://lh3.googleusercontent.com/a/photo=s120" },
  starRating: "FIVE",
  comment: "Very helpful team.",
  createTime: "2026-11-02T10:15:00.000Z",
  updateTime: "2026-11-03T08:00:00.000Z",
  ...over,
});

describe("Google reviews", () => {
  it("turns a review into our row", () => {
    expect(toReviewRow(review({ reviewReply: { comment: " Thank you! ", updateTime: "2026-11-04T00:00:00Z" } }))).toEqual({
      googleId: "abc", authorName: "Priya Shah", authorPhoto: "https://lh3.googleusercontent.com/a/photo=s120", rating: 5,
      comment: "Very helpful team.", reply: "Thank you!", replyAt: new Date("2026-11-04T00:00:00Z"),
      postedAt: new Date("2026-11-02T10:15:00.000Z"), editedAt: new Date("2026-11-03T08:00:00.000Z"),
    });
  });
  it("maps every star rating", () => {
    expect(["ONE", "TWO", "THREE", "FOUR", "FIVE"].map(s => toReviewRow(review({ starRating: s }))?.rating)).toEqual([1, 2, 3, 4, 5]);
  });
  it("skips reviews it can't read", () => {
    expect(toReviewRow(review({ starRating: "STAR_RATING_UNSPECIFIED" }))).toBeNull();
    expect(toReviewRow(review({ starRating: "SIX" }))).toBeNull();
    expect(toReviewRow({ reviewId: "x" })).toBeNull();
    expect(toReviewRow(review({ createTime: "not a date" }))).toBeNull();
  });
  it("keeps a rating without a comment", () => expect(toReviewRow(review({ comment: undefined }))?.comment).toBe(""));
  it("hides anonymous reviewers and photos from other hosts", () => {
    expect(toReviewRow(review({ reviewer: { displayName: "X", profilePhotoUrl: "https://lh3.googleusercontent.com/p", isAnonymous: true } })))
      .toMatchObject({ authorName: "A Google user", authorPhoto: null });
    expect(toReviewRow(review({ reviewer: { displayName: "Ravi", profilePhotoUrl: "https://evil.example/p.png" } }))?.authorPhoto).toBeNull();
    expect(toReviewRow(review({ reviewer: { displayName: "Ravi", profilePhotoUrl: "http://lh3.googleusercontent.com/p" } }))?.authorPhoto).toBeNull();
  });
  it("keeps the reviewer's own words, not Google's translation", () => {
    expect(originalComment("ખૂબ સરસ\n\n(Translated by Google)\nVery nice")).toBe("ખૂબ સરસ");
    expect(originalComment("(Translated by Google) Very nice\n\n(Original)\nખૂબ સરસ")).toBe("ખૂબ સરસ");
    expect(originalComment("(Translated by Google) Very nice")).toBe("Very nice");
    expect(originalComment("  Plain  ")).toBe("Plain");
    expect(originalComment(undefined)).toBe("");
  });
  it("reads the summary only when it is whole", () => {
    const ok = { averageRating: 4.86, totalReviewCount: 41, profileUrl: "https://maps.google.com/?cid=1", writeReviewUrl: null, title: "GoAbroadly", syncedAt: "2026-12-24T10:00:00.000Z" };
    expect(readReviewSummary(ok)).toEqual(ok);
    expect(readReviewSummary({ ...ok, averageRating: 7 })).toBeNull();
    expect(readReviewSummary(undefined)).toBeNull();
  });
  it("shows the rating with one decimal", () => {
    expect(formatRating(4.86)).toBe("4.9");
    expect(formatRating(5)).toBe("5.0");
  });
  it("checks replies", () => {
    expect(replySchema.safeParse({ id: "a", comment: "  " }).success).toBe(false);
    expect(replySchema.parse({ id: "a", comment: " Thanks " }).comment).toBe("Thanks");
  });
});
