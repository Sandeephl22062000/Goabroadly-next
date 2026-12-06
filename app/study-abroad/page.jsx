import Hero from "@/components/Hero";
import { GlobeStage } from "@/components/Stages";
import { Cta, Section } from "@/components/Blocks";
import DestCard from "@/components/DestCard";
import { COUNTRY, GUIDES } from "@/lib/site";
import { getGuide } from "@/lib/data";

export const metadata = { title: "Study Abroad", description: "Study abroad country guides from GoAbroadly." };

export default function StudyAbroad() {
  return (
    <>
      <Hero crumbs={[[null, "Study Abroad"]]} kicker="Study abroad" title="Transform your future with a world-class international education"
        lead="Ten country guides covering universities, costs, scholarships, student life and the visa process."
        stage={<GlobeStage pins={[["UK", { left: "8%", top: "22%" }], ["Canada", { right: "6%", top: "26%" }], ["Australia", { left: "10%", bottom: "16%" }], ["Germany", { right: "10%", bottom: "12%" }]]} />} />
      <Section id="guides" title="Pick a country guide">
        <div className="dest">
          {GUIDES.map(g => <DestCard key={g} country={COUNTRY[g]} text={getGuide(g).summary} links={[[`/study-abroad/${g}`, "Explore guide"], [`/countries/${g}`, "Country page"]]} />)}
        </div>
      </Section>
      <Cta />
    </>
  );
}
