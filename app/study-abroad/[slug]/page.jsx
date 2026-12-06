import Link from "next/link";
import Hero from "@/components/Hero";
import { PostcardStage } from "@/components/Stages";
import { Cards, Cta, Faq, Panel, Prose, Section, Ticks, Toc } from "@/components/Blocks";
import { COUNTRY, GUIDES } from "@/lib/site";
import { getGuide } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(slug => ({ slug }));
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: `Study in ${COUNTRY[slug].name}`, description: getGuide(slug).summary };
}

export default async function Guide({ params }) {
  const { slug } = await params, c = COUNTRY[slug], d = getGuide(slug);
  return (
    <>
      <Hero crumbs={[["/study-abroad", "Study Abroad"], [null, c.name]]} kicker="Country guide" title={`Study in ${c.name}`} lead={d.summary} tint={c.ink}
        stage={<PostcardStage country={c} sub="Study guide" foot="Universities, costs, visas" />} />
      <Toc items={[["intro", "Overview"], ["universities", "Universities"], ["costs", "Costs"], ["scholarships", "Scholarships"], ["life", "Student life"], ["visa", "Visa"], ["faq", "FAQ"]]} />
      <Section id="intro" title={`Why students choose ${c.name}`}>
        <Prose paras={d.intro}>
          <div className="ctas" style={{ marginTop: 24 }}><Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link><Link className="btn btn-s" href={`/countries/${slug}`}>{c.name} visa details</Link></div>
        </Prose>
      </Section>
      <Section id="universities" title="Top universities">
        <ul className="unis simple" style={{ "--ink": c.ink }}>{d.unis.map(u => <li key={u} className="rv"><b>{u}</b></li>)}</ul>
      </Section>
      <Section id="costs" title="Tuition fees and living costs"><Panel><Ticks items={d.fees} /></Panel></Section>
      <Section id="scholarships" title="Scholarships"><Cards items={d.schol.map(title => ({ icon: "award", title }))} /></Section>
      <Section id="life" title="Student life"><Panel><Ticks items={d.life} /></Panel></Section>
      <Section id="visa" title="Visa process"><Panel><Ticks items={d.visa} /></Panel></Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Cta />
    </>
  );
}
