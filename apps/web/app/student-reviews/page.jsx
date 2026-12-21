import "../reviews.css";
import Hero from "@/components/Hero";
import ReviewWall, { GoogleBadge } from "@/components/ReviewWall";
import { REVIEWS } from "@/data/reviews";
import { Cta, Section, Stats, WhyGa } from "@/components/Blocks";

export const metadata = { title: "Student Reviews", description: "GoAbroadly student reviews: 4.9 Google rating from 2,000+ reviews." };

export default function Reviews() {
  return (
    <>
      <Hero solo crumbs={[[null, "Student Reviews"]]} kicker="Real stories, real results" title="What our students say"
        lead="Thousands of students have trusted GoAbroadly with their study abroad dreams. Our reviews live on Google, where students rate us 4.9." />
      <Section id="reviews" title="Reviews from our students" center>
        <div className="rv-wall"><GoogleBadge /><ReviewWall reviews={REVIEWS} max={REVIEWS.length} /></div>
      </Section>
      <Section id="numbers" title="Our record" center><Stats /></Section>
      <Section id="why" title="What students value"><WhyGa /></Section>
      <Cta />
    </>
  );
}
