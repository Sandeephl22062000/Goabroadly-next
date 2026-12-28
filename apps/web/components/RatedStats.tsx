import { Stats } from "@/components/Blocks";
import { STATS } from "@/lib/site";
import { getReviewSummary, ratingStats } from "@/lib/data/reviews";

/** The site's stats, with the Google rating last (as Google reports it; left out before the first sync). */
export default async function RatedStats() {
  return <Stats items={[...STATS, ...ratingStats(await getReviewSummary())]} />;
}
