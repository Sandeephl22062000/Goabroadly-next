import Hero from "@/components/Hero";
import { DocStage } from "@/components/Stages";
import { Cards, Cta, Section } from "@/components/Blocks";
import FilterBar from "@/components/FilterBar";
import { VISAS, VISA_ICON } from "@/lib/site";
import { getVisa } from "@/lib/data";

export const metadata = { title: "Visa Types", description: "Study, work and immigration visa guidance from GoAbroadly." };

export default function VisaTypes() {
  const items = Object.entries(VISAS).flatMap(([g, list]) => list.map(slug => { const v = getVisa(slug); return { icon: VISA_ICON[g], title: v.name, text: v.tag, href: `/visa-types/${slug}`, tags: g.toLowerCase() }; }));
  return (
    <>
      <Hero crumbs={[[null, "Visa Types"]]} kicker="Visa types" title="Visa guidance for study, work and immigration"
        lead="Twelve visa pathways explained: who qualifies, which documents you need, and how we file them with you."
        stage={<DocStage name="Student Visa" group="Study" items={["Offer letter", "Academic records", "English test", "Financial proof", "Passport"]} />} />
      <Section id="vt" title="Find your visa">
        <FilterBar target="#vt .card" label="Filter visa types" options={Object.keys(VISAS).map(g => [g.toLowerCase(), g])} />
        <Cards items={items} />
      </Section>
      <Cta />
    </>
  );
}
