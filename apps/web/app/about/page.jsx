import Link from "next/link";
import Hero from "@/components/Hero";
import { GlobeStage } from "@/components/Stages";
import { Cards, Cta, Panel, Prose, Section, Stats, Ticks } from "@/components/Blocks";

export const metadata = { title: "About Us", description: "About GoAbroadly, study abroad consultancy in Ahmedabad since 2010." };

export default function About() {
  return (
    <>
      <Hero crumbs={[[null, "About"]]} kicker="About GoAbroadly" title="Making international education reachable for every student"
        lead="A study abroad consultancy from Ahmedabad that has helped 25,000+ students reach top universities worldwide since 2010."
        stage={<GlobeStage pins={[["Since 2010", { left: "4%", top: "18%" }], ["25,000+ students", { right: 0, top: "30%" }], ["200+ universities", { left: "6%", bottom: "16%" }]]} />} />
      <Section id="numbers" title="GoAbroadly in numbers" center>
        <Stats items={[["2010", "", "Founded"], ["25000", "+", "Students helped"], ["200", "+", "Partner universities"], ["98", "%", "Visa success rate"]]} />
      </Section>
      <Section id="story" title="Our story">
        <div className="two">
          <Prose paras={["GoAbroadly began as a small team of educators and has grown into a wider network of experts.", "We believe every student should have access to world-class education, wherever they live."]} />
          <ol className="tl rv">
            <li><b>2010</b><p>Founded in Ahmedabad by a small team of educators.</p></li>
            <li><b>200+</b><p>Partner universities across the USA, Canada, the UK, Australia and Germany.</p></li>
            <li><b>25,000+</b><p>Students helped to reach top universities worldwide.</p></li>
          </ol>
        </div>
      </Section>
      <Section id="mission" title="Our mission">
        <Panel><Ticks items={["End-to-end support across the whole study abroad process", "Profiling students and finding universities that match their career goals", "Help with Statements of Purpose (SOPs) and Letters of Recommendation (LORs)", "Partnerships with more than 200 universities in the USA, Canada, the UK, Australia and Germany"]} /></Panel>
      </Section>
      <Section id="why" title="Why choose us">
        <Cards items={[
          { icon: "users", title: "Certified counsellors", text: "A team of certified counsellors and immigration specialists covering admissions, scholarships and visa processing" },
          { icon: "cap", title: "Personal mentoring", text: "Personalised mentoring and targeted IELTS and PTE test preparation" },
          { icon: "award", title: "98% visa success", text: "A reported 98% visa success rate across our applications" },
        ]} />
      </Section>
      <Section id="reviews" title="What students say">
        <Stats items={[["4.9", "", "Google rating"], ["2000", "+", "Google reviews"]]} style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))", maxWidth: 640 }} />
        <p style={{ marginTop: 20 }}><Link className="more" href="/student-reviews">Student reviews</Link></p>
      </Section>
      <Cta />
    </>
  );
}
