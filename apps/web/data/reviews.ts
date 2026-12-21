// Student reviews for the review wall (components/ReviewWall.tsx) on / and /student-reviews.
// Only real reviews the student has agreed to share may go here, copied as written from the Google profile, with the
// link to the review. The three entries below are placeholders (TODO_REAL_REVIEW), shown clearly marked so the layout
// can be reviewed: replace them with real reviews (never edit them into reviews) before launch.

export type Review = {
  name: string;
  /** a photo the student agreed to share, under /public (optional) */
  photo?: string;
  course: string;
  university: string;
  country: string;
  quote: string;
  /** 1 to 5 */
  rating: number;
  source: "Google";
  /** the review on Google */
  url: string;
  /** true for the placeholders only */
  placeholder?: boolean;
};

export const REVIEWS: Review[] = [1, 2, 3].map(n => ({
  name: `TODO_REAL_REVIEW ${n}`,
  course: "TODO_REAL_REVIEW: course",
  university: "TODO_REAL_REVIEW: university",
  country: "TODO_REAL_REVIEW: country",
  quote: "TODO_REAL_REVIEW: paste a real review here, word for word, with the student's permission.",
  rating: 5,
  source: "Google" as const,
  url: "TODO_GOOGLE_URL",
  placeholder: true,
}));
