import Link from "next/link";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import { PostcardStage } from "@/components/Stages";
import { Cards, Cta, Faq, Panel, Prose, Section, Stats, Ticks, Toc, WhyGa } from "@/components/Blocks";
import Checklist from "@/components/Checklist";
import { COUNTRIES, COUNTRY, GUIDES } from "@/lib/site";
import { getCountry } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => COUNTRIES.map(c => ({ slug: c.slug }));
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: `Study in ${COUNTRY[slug].name}`, description: getCountry(slug).tag };
}

export default async function Country({ params }) {
  const { slug } = await params, c = COUNTRY[slug], d = getCountry(slug), v = d.visa;
  const facts = [[v.name.split(" (")[0], "your study visa"], ...(v.time && v.time.length < 40 ? [[v.time, "typical processing"]] : [])];
  return (
    <>
      <Hero crumbs={[["/countries", "Countries"], [null, c.name]]} kicker={`Study in ${c.name}`} title={`${c.name}, your gateway to global education`}
        lead={d.tag} tint={c.ink} stage={<PostcardStage country={c} />} facts={facts} />
      <Toc items={[["overview", "Overview"], ["visa", "Visa"], ["why-country", `Why ${c.name}`], ["universities", "Universities"], ["careers", "Careers"], ["faq", "FAQ"]]} />
      <Section id="overview" title="Destination overview">
        <div className="two">
          <Prose paras={d.overview}>
            {GUIDES.includes(slug) && <div className="ctas" style={{ marginTop: 24 }}><Link className="btn btn-s" href={`/study-abroad/${slug}`}>Read the {c.name} study guide</Link></div>}
          </Prose>
          <Panel title="We help you with"><Ticks items={d.helps} /></Panel>
        </div>
      </Section>
      <Section id="visa" title="Visa information">
        <Checklist storageKey={"c-" + slug} items={v.req.map(r => [r, ""])} intro={`${v.name}: tick off each requirement as you prepare it.`} />
        <div className="two" style={{ marginTop: 28 }}>
          <Panel title="How we help with your visa"><Ticks items={v.helps} /></Panel>
          <div className="rv">{v.time && <div className="time"><Icon name="clock" /><div><b>{v.time}</b><small>Typical processing</small></div></div>}</div>
        </div>
      </Section>
      <Section id="why-country" title={`Why study in ${c.name}`}><Cards items={d.why.map(title => ({ title }))} /></Section>
      <Section id="universities" title="Renowned universities">
        <ul className="unis" style={{ "--ink": c.ink }}>{d.unis.map(([a, b]) => <li key={a} className="rv"><b>{a}</b><span>{b}</span></li>)}</ul>
      </Section>
      <Section id="careers" title="Career opportunities"><Panel><Ticks items={d.careers} /></Panel></Section>
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /><div style={{ height: 28 }} /><Stats /></Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Cta />
    </>
  );
}
