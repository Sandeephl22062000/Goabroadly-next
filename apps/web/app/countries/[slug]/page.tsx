import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import { PostcardStage } from "@/components/Stages";
import RatedStats from "@/components/RatedStats";
import { Cards, Cta, Faq, Panel, Prose, Section, Ticks, Toc, WhyGa } from "@/components/Blocks";
import Checklist from "@/components/Checklist";
import { getCountries, getCountry } from "@/lib/data/countries";
import { getGuide } from "@/lib/data/guides";
import { CostCard, GuideLinks, UniWall, visaSteps } from "@/components/guide/GuideExtras";
import VisaTimeline from "@/components/guide/VisaTimeline";
import "../../guide.css";

type Props = { params: Promise<{ slug: string }> };

// pages for every country are built ahead; one added later is built on its first visit
export async function generateStaticParams() {
  return (await getCountries()).map(c => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug, d = await getCountry(slug);
  if (!d) return {};
  const title = d.seoTitle || `Study in ${d.name}`, description = d.seoDescription || d.tag;
  // the overview and visa page; the long study guide (/study-abroad/[slug]) is canonical to itself
  return { title, description, alternates: { canonical: `/countries/${slug}` }, openGraph: { title, description, images: d.ogImage ? [{ url: d.ogImage.url, alt: d.ogImage.alt }] : undefined } };
}

export default async function Country({ params }: Props) {
  const { slug } = await params, d = await getCountry(slug);
  if (!d) notFound();
  // the cost card's figures come from the study guide's own fee lines (none without a guide: every row TODO)
  const guide = d.hasGuide ? await getGuide(slug) : null;
  const c = { name: d.name, code: d.code, lm: d.lm, ink: d.ink }, v = d.visa;
  const facts: [string, string][] = [[v.name.split(" (")[0] ?? v.name, "your study visa"], ...(v.time && v.time.length < 40 ? [[v.time, "typical processing"] as [string, string]] : [])];
  return (
    <>
      <Hero crumbs={[["/countries", "Countries"], [null, c.name]]} kicker={`Study in ${c.name}`} title={`${c.name}, your gateway to global education`}
        lead={d.tag} tint={c.ink} stage={<PostcardStage country={c} />} facts={facts} />
      <Toc items={[["overview", "Overview"], ["visa", "Visa"], ["costs", "Costs"], ["why-country", `Why ${c.name}`], ["universities", "Universities"], ["careers", "Careers"], ["faq", "FAQ"]]} />
      <Section id="overview" title="Destination overview">
        <div className="two">
          <Prose paras={d.overview}>
            {d.hasGuide && <div className="ctas" style={{ marginTop: 24 }}><Link className="btn btn-s" href={`/study-abroad/${slug}`}>Read the {c.name} study guide</Link></div>}
          </Prose>
          <Panel title="We help you with"><Ticks items={d.helps} /></Panel>
        </div>
        {d.hasGuide && <GuideLinks slug={slug} name={c.name} here="country" />}
      </Section>
      <Section id="visa" title="Visa information">
        <Checklist storageKey={"c-" + slug} items={v.req.map(r => [r, ""])} intro={`${v.name}: tick off each requirement as you prepare it.`} />
        <div className="two" style={{ marginTop: 28 }}>
          <Panel title="How we help with your visa"><Ticks items={v.helps} /></Panel>
          <div className="rv">{v.time && <div className="time"><Icon name="clock" /><div><b>{v.time}</b><small>Typical processing</small></div></div>}</div>
        </div>
        <h3 className="gx-h">Your visa timeline</h3>
        <VisaTimeline steps={visaSteps(v.time)} />
      </Section>
      <Section id="costs" title={`What it costs to study in ${c.name}`}>
        <CostCard lines={guide?.fees ?? []} guideHref={guide ? `/study-abroad/${slug}#costs` : undefined} />
      </Section>
      <Section id="why-country" title={`Why study in ${c.name}`}><Cards items={d.why.map(title => ({ title }))} /></Section>
      <Section id="universities" title="Renowned universities">
        <UniWall names={d.unis.map(([a]) => a)} ink={c.ink} />
        <ul className="unis" style={{ "--ink": c.ink } as CSSProperties}>{d.unis.map(([a, b]) => <li key={a} className="rv"><b>{a}</b><span>{b}</span></li>)}</ul>
      </Section>
      <Section id="careers" title="Career opportunities"><Panel><Ticks items={d.careers} /></Panel></Section>
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /><div style={{ height: 28 }} /><RatedStats /></Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Cta />
    </>
  );
}
