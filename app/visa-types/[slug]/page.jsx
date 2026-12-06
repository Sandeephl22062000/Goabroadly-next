import Hero from "@/components/Hero";
import { DocStage } from "@/components/Stages";
import { Cards, Cta, Faq, Section, Stats, Steps, Toc, WhyGa } from "@/components/Blocks";
import Checklist from "@/components/Checklist";
import { VISAS, VISA_ICON } from "@/lib/site";
import { getVisa } from "@/lib/data";

const GROUP = Object.fromEntries(Object.entries(VISAS).flatMap(([g, list]) => list.map(s => [s, g])));
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(GROUP).map(slug => ({ slug }));
export async function generateMetadata({ params }) {
  const d = getVisa((await params).slug);
  return { title: d.name, description: d.tag };
}

export default async function Visa({ params }) {
  const { slug } = await params, d = getVisa(slug), g = GROUP[slug];
  const others = VISAS[g].filter(x => x !== slug).map(x => { const v = getVisa(x); return { icon: VISA_ICON[g], title: v.name, text: v.tag, href: `/visa-types/${x}` }; });
  return (
    <>
      <Hero crumbs={[["/visa-types", "Visa Types"], [null, d.name]]} kicker={`${g} visa`} title={d.name} lead={d.tag} tint="#1D4ED8"
        stage={<DocStage name={d.name} group={g} items={d.elig.slice(0, 5).map(e => e[0])} />}
        facts={[[g, "category"], ["5 steps", "from file to decision"], [`${d.docs.length} documents`, "in your checklist"]]} />
      <Toc items={[["eligibility", "Eligibility"], ["documents", "Documents"], ["process", "Process"], ["why", "Why us"], ["faq", "FAQ"]]} />
      <Section id="eligibility" title="Eligibility criteria" sub="Meet these essentials to simplify the process and improve your chances.">
        <Cards items={d.elig.map(([title, text]) => ({ title, text }))} />
      </Section>
      <Section id="documents" title="Required documents">
        <Checklist storageKey={slug} items={d.docs} intro="Tick each document as you gather it. Your progress stays in this browser only." />
      </Section>
      <Section id="process" title="Application process"><Steps items={d.steps} /></Section>
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /><div style={{ height: 28 }} /><Stats /></Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Section id="more" title={`Other ${g.toLowerCase()} visas`}><Cards items={others} /></Section>
      <Cta />
    </>
  );
}
