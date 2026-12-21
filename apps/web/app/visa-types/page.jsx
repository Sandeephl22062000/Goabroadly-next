import Hero from "@/components/Hero";
import VisaDesk from "@/components/VisaDesk";
import VisaJourney from "@/components/VisaJourney";
import VisaFilter from "@/components/VisaFilter";
import { Cta, Section, Stats, WhyGa } from "@/components/Blocks";
import { VISAS, VISA_ICONS } from "@/lib/site";
import { getVisa } from "@/lib/content-json";

export const metadata = { title: "Visa Types", description: "Study, work and immigration visa guidance from GoAbroadly: who qualifies, the documents you need and how we file them with you." };

// each category keeps its own family of colours, one per visa
const TINTS = { Study: ["#2F6BFF", "#7C5CFF", "#2FA7E0", "#3A5BFF"], Work: ["#F0642D", "#E0457B", "#D98A0B", "#C2410C"], Immigration: ["#12A594", "#1FAF6B", "#2F8BFF", "#9B5CF6"] };
const SUBS = { Study: "Learn at a university abroad", Work: "Build your career overseas", Immigration: "Settle with your family for the long term" };

export default function VisaTypes() {
  let no = 0;
  const stages = Object.entries(VISAS).map(([group, slugs]) => ({
    name: group, sub: SUBS[group],
    items: slugs.map((slug, k) => ({ ...getVisa(slug), slug, group, no: ++no, icon: VISA_ICONS[slug], tint: TINTS[group][k % TINTS[group].length] })),
  }));
  return (
    <>
      <Hero crumbs={[[null, "Visa Types"]]} kicker="Visa types" title="Visa guidance for study, work and immigration"
        lead="Twelve visa pathways explained: who qualifies, which documents you need, and how we file them with you. Scroll to see them all."
        stage={<VisaDesk items={stages.flatMap(st => st.items.map(({ slug, name, group, icon, tint }) => ({ slug, name, group, icon, tint })))} />}
        facts={[["12", "visa pathways"], ["3", "categories"], ["5 steps", "from file to decision"]]} />
      <VisaFilter groups={stages.map(st => st.name)}
        items={stages.flatMap(st => st.items.map(({ slug, name, group, tag, icon, tint, elig, docs }) => ({ slug, name, group, tag, icon, tint, elig: elig.map(([t]) => t), docs: docs.map(([t]) => t) })))} />
      <VisaJourney stages={stages} />
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /><div style={{ height: 28 }} /><Stats /></Section>
      <Cta />
    </>
  );
}
