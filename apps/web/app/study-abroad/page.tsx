import type { Metadata } from "next";
import Hero from "@/components/Hero";
import { GlobeStage } from "@/components/Stages";
import { Cta, Section } from "@/components/Blocks";
import DestCard from "@/components/DestCard";
import StudyGlobe from "@/components/StudyGlobe";
import { getGuides } from "@/lib/data/guides";
import { PASSPORT } from "@/data/home";

export const metadata: Metadata = { title: "Study Abroad", description: "Study abroad country guides from GoAbroadly." };

export default async function StudyAbroad() {
  const guides = await getGuides();
  // the hero globe's routes: one per guide, to the city the passport hero flies to
  const places = guides.flatMap(g => { const p = PASSPORT[g.slug]; return p ? [{ slug: g.slug, name: p.city, lat: p.lat, lon: p.lon }] : []; });
  return (
    <>
      <Hero crumbs={[[null, "Study Abroad"]]} kicker="Study abroad" title="Transform your future with a world-class international education"
        lead="Ten country guides covering universities, costs, scholarships, student life and the visa process."
        stage={<StudyGlobe places={places}
          poster={<GlobeStage pins={[["UK", { left: "8%", top: "22%" }], ["Canada", { right: "6%", top: "26%" }], ["Australia", { left: "10%", bottom: "16%" }], ["Germany", { right: "10%", bottom: "12%" }]]} />} />} />
      <Section id="guides" title="Pick a country guide">
        <div className="dest">
          {guides.map(g => <DestCard key={g.slug} country={g.country} text={g.summary} links={[[`/study-abroad/${g.slug}`, "Explore guide"], [`/countries/${g.slug}`, "Country page"]]} />)}
        </div>
      </Section>
      <Cta />
    </>
  );
}
