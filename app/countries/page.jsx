import Hero from "@/components/Hero";
import { GlobeStage } from "@/components/Stages";
import { Cta, Section } from "@/components/Blocks";
import FilterBar from "@/components/FilterBar";
import DestCard from "@/components/DestCard";
import { COUNTRIES, GUIDES, REGION } from "@/lib/site";
import { getCountry } from "@/lib/data";

export const metadata = { title: "Study Destinations", description: "Twelve study abroad destinations with GoAbroadly." };

export default function Countries() {
  return (
    <>
      <Hero crumbs={[[null, "Countries"]]} kicker="Study destinations" title="Find the best country for your international education"
        lead="Twelve destinations, each with its own visa rules, costs and career paths. Hover or tap a card to turn it over."
        stage={<GlobeStage pins={[["London", { left: "6%", top: "18%" }], ["Toronto", { right: "4%", top: "30%" }], ["Sydney", { left: "14%", bottom: "18%" }], ["Berlin", { right: "12%", bottom: "10%" }]]} />} />
      <Section id="dest" title="Choose your destination">
        <FilterBar target="#dest .dcard" label="Filter by region" options={Object.entries(REGION)} />
        <div className="dest">
          {COUNTRIES.map(c => (
            <DestCard key={c.slug} country={c} text={getCountry(c.slug).tag}
              links={[[`/countries/${c.slug}`, "Explore"], ...(GUIDES.includes(c.slug) ? [[`/study-abroad/${c.slug}`, "Study guide"]] : [])]} />
          ))}
        </div>
      </Section>
      <Cta />
    </>
  );
}
