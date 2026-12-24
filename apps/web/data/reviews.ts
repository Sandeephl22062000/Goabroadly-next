// A student review as the review wall (components/ReviewWall.tsx) shows it on /student-reviews. The reviews are the
// GoAbroadly Google profile's, copied by the admin's sync (Google reviews screen) and read by lib/data/reviews.ts:
// shown word for word, with the reviewer's name and photo as Google has them. Never add reviews by hand.
export type Review = {
  id: string;
  name: string;
  /** the reviewer's Google profile photo (googleusercontent.com), when they have one */
  photo: string | null;
  quote: string;
  /** 1 to 5 */
  rating: number;
  /** when it was posted on Google (ISO) */
  date: string;
  /** GoAbroadly's public reply on Google, if any */
  reply: string | null;
  /** the profile on Google Maps, where the review can be read */
  url: string | null;
};
