import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import { PostcardStage } from "@/components/Stages";
import { Cards, Cta, Faq, Panel, Prose, Section, Stats, Ticks, Toc, WhyGa } from "@/components/Blocks";
import Checklist from "@/components/Checklist";
import { getCountries, getCountry } from "@/lib/data/countries";

type Props = { params: Promise<{ slug: string }> };

// pages for every country are built ahead; one added later is built on its first visit
export async function generateStaticParams() {
  return (await getCountries()).map(c => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getCountry((await params).slug);
  if (!d) return {};
  const title = d.seoTitle || `Study in ${d.name}`, description = d.seoDescription || d.tag;
  return { title, description, openGraph: { title, description, images: d.ogImage ? [{ url: d.ogImage.url, alt: d.ogImage.alt }] : undefined } };
}

export default async function Country({ params }: Props) {
  const { slug } = await params, d = await getCountry(slug);
  if (!d) notFound();
  const c = { name: d.name, code: d.code, lm: d.lm, ink: d.ink }, v = d.visa;
  const facts: [string, string][] = [[v.name.split(" (")[0] ?? v.name, "your study visa"], ...(v.time && v.time.length < 40 ? [[v.time, "typical processing"] as [string, string]] : [])];
  return (
    <>
      <Hero crumbs={[["/countries", "Countries"], [null, c.name]]} kicker={`Study in ${c.name}`} title={`${c.name}, your gateway to global education`}
        lead={d.tag} tint={c.ink} stage={<PostcardStage country={c} />} facts={facts} />
      <Toc items={[["overview", "Overview"], ["visa", "Visa"], ["why-country", `Why ${c.name}`], ["universities", "Universities"], ["careers", "Careers"], ["faq", "FAQ"]]} />
      <Section id="overview" title="Destination overview">
        <div className="two">
          <Prose paras={d.overview}>
            {d.hasGuide && <div className="ctas" style={{ marginTop: 24 }}><Link className="btn btn-s" href={`/study-abroad/${slug}`}>Read the {c.name} study guide</Link></div>}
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
        <ul className="unis" style={{ "--ink": c.ink } as CSSProperties}>{d.unis.map(([a, b]) => <li key={a} className="rv"><b>{a}</b><span>{b}</span></li>)}</ul>
      </Section>
      <Section id="careers" title="Career opportunities"><Panel><Ticks items={d.careers} /></Panel></Section>
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /><div style={{ height: 28 }} /><Stats /></Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Cta />
    </>
  );
}
