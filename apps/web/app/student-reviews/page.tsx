import "../reviews.css";
import type { Metadata } from "next";
import { formatRating } from "@ga/shared/google-reviews";
import Hero from "@/components/Hero";
import ReviewWall, { GoogleBadge } from "@/components/ReviewWall";
import RatedStats from "@/components/RatedStats";
import { Cta, Section, WhyGa } from "@/components/Blocks";
import { getGoogleReviews } from "@/lib/data/reviews";

// The reviews are the GoAbroadly Google profile's, copied by the admin's sync and refreshed when it runs (cache tag
// "reviews"). The rating and count are Google's own figures; until the first sync, the page links to Google instead.
export async function generateMetadata(): Promise<Metadata> {
  const { summary } = await getGoogleReviews();
  return {
    title: "Student Reviews",
    description: summary && summary.totalReviewCount > 0
      ? `GoAbroadly on Google: rated ${formatRating(summary.averageRating)} out of 5 from ${summary.totalReviewCount.toLocaleString("en-IN")} reviews. Read what students say, in their own words.`
      : "Read what students say about GoAbroadly on Google, in their own words.",
  };
}

export default async function Reviews() {
  const { summary, reviews } = await getGoogleReviews();
  const profile = summary?.profileUrl;
  return (
    <>
      <Hero solo crumbs={[[null, "Student Reviews"]]} kicker="Real stories, real results" title="What our students say"
        lead="Our reviews live on Google, written by the students and families we have helped. Here they are, word for word." />
      <Section id="reviews" title="Reviews from Google" center>
        <div className="rv-wall">
          {summary && summary.totalReviewCount > 0 && <GoogleBadge summary={summary} />}
          {reviews.length > 0
            ? <ReviewWall reviews={reviews} max={reviews.length} />
            : <p className="rv-empty">{profile
                ? <>Read our reviews on <a href={profile} target="_blank" rel="noopener">Google<span className="sr"> (opens in a new tab)</span></a>.</>
                : "Our Google reviews will appear here soon."}</p>}
          {/* the wall shows the newest few (WALL_MAX); the rest are a click away on Google */}
          {summary && profile && summary.totalReviewCount > reviews.length && reviews.length > 0 &&
            <a className="more" href={profile} target="_blank" rel="noopener">See all {summary.totalReviewCount.toLocaleString("en-IN")} reviews on Google<span className="sr"> (opens in a new tab)</span></a>}
          {summary?.writeReviewUrl && <a className="btn btn-s" href={summary.writeReviewUrl} target="_blank" rel="noopener">Studied abroad with us? Write a review<span className="sr"> (opens Google in a new tab)</span></a>}
        </div>
      </Section>
      <Section id="numbers" title="Our record" center><RatedStats /></Section>
      <Section id="why" title="What students value"><WhyGa /></Section>
      <Cta />
    </>
  );
}
