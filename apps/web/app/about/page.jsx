import "./about.css";
import Link from "next/link";
import Hero from "@/components/Hero";
import StudyGlobe from "@/components/StudyGlobe";
import TeamCards from "@/components/about/TeamCards";
import { TEAM } from "@/data/team";
import { PASSPORT } from "@/data/home";
import { GlobeStage } from "@/components/Stages";
import { getReviewSummary, ratingStats } from "@/lib/data/reviews";
import { Cards, Cta, Panel, Prose, Section, Stats, Ticks } from "@/components/Blocks";

export const metadata = { title: "About Us", description: "About GoAbroadly, study abroad consultancy in Ahmedabad since 2010." };

// the hero globe's pins: Ahmedabad (always in the scene) and the destinations we advise on
const PLACES = Object.entries(PASSPORT).map(([slug, p]) => ({ slug, name: p.city, lat: p.lat, lon: p.lon }));
// Our story, as entry stamps on a passport page: [stamp, its small line, the milestone]
const STORY = [
  ["2010", "Founded", "Founded in Ahmedabad by a small team of educators."],
  ["200+", "Universities", "Partner universities across the USA, Canada, the UK, Australia and Germany."],
  ["25,000+", "Students", "Students helped to reach top universities worldwide."],
];

export default async function About() {
  const rating = ratingStats(await getReviewSummary(), true);
  return (
    <>
      <Hero crumbs={[[null, "About"]]} kicker="About GoAbroadly" title="Making international education reachable for every student"
        lead="A study abroad consultancy from Ahmedabad that has helped 25,000+ students reach top universities worldwide since 2010."
        stage={<StudyGlobe places={PLACES} orangePins fullOnly
          poster={<GlobeStage pins={[["Since 2010", { left: "4%", top: "18%" }], ["25,000+ students", { right: 0, top: "30%" }], ["200+ universities", { left: "6%", bottom: "16%" }]]} />} />} />
      <Section id="numbers" title="GoAbroadly in numbers" center>
        <Stats items={[["2010", "", "Founded"], ["25000", "+", "Students helped"], ["200", "+", "Partner universities"], ["98", "%", "Visa success rate"]]} />
      </Section>
      <Section id="story" title="Our story">
        <div className="two">
          <Prose paras={["GoAbroadly began as a small team of educators and has grown into a wider network of experts.", "We believe every student should have access to world-class education, wherever they live."]} />
          <div className="pp-page rv">
            <ol>
              {STORY.map(([stamp, small, text], i) => (
                <li key={stamp} style={{ "--i": i }}><span className={`pp-stamp${stamp.length > 5 ? " long" : ""}`}><span>{stamp}<small>{small}</small></span></span><p>{text}</p></li>
              ))}
            </ol>
          </div>
        </div>
      </Section>
      <Section id="mission" title="Our mission">
        <Panel><Ticks items={["End-to-end support across the whole study abroad process", "Profiling students and finding universities that match their career goals", "Help with Statements of Purpose (SOPs) and Letters of Recommendation (LORs)", "Partnerships with more than 200 universities in the USA, Canada, the UK, Australia and Germany"]} /></Panel>
      </Section>
      <Section id="team" title="Meet your counsellors" sub="The people who will guide you from your first call to your first day abroad.">
        <TeamCards team={TEAM} />
      </Section>
      <Section id="why" title="Why choose us">
        <Cards items={[
          { icon: "users", title: "Certified counsellors", text: "A team of certified counsellors and immigration specialists covering admissions, scholarships and visa processing" },
          { icon: "cap", title: "Personal mentoring", text: "Personalised mentoring and targeted IELTS and PTE test preparation" },
          { icon: "award", title: "98% visa success", text: "A reported 98% visa success rate across our applications" },
        ]} />
      </Section>
      <Section id="reviews" title="What students say">
        {rating.length > 0 && <Stats items={rating} style={{ maxWidth: 640 }} />}
        <p style={{ marginTop: 20 }}><Link className="more" href="/student-reviews">Student reviews</Link></p>
      </Section>
      <Cta />
    </>
  );
}
