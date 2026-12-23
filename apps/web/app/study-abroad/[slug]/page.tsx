import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/Hero";
import { PostcardStage } from "@/components/Stages";
import { Cards, Cta, Faq, Panel, Prose, Section, Ticks, Toc } from "@/components/Blocks";
import { getGuide, getGuides } from "@/lib/data/guides";
import { getCountry } from "@/lib/data/countries";
import { CostCard, GuideLinks, UniWall, visaSteps } from "@/components/guide/GuideExtras";
import VisaTimeline from "@/components/guide/VisaTimeline";
import "../../guide.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getGuides()).map(g => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug, d = await getGuide(slug);
  if (!d) return {};
  const title = d.seoTitle || `Study in ${d.country.name}`, description = d.seoDescription || d.summary;
  // the long study guide; the country's overview and visa page (/countries/[slug]) is canonical to itself
  return { title, description, alternates: { canonical: `/study-abroad/${slug}` }, openGraph: { title, description, images: d.ogImage ? [{ url: d.ogImage.url, alt: d.ogImage.alt }] : undefined } };
}

export default async function Guide({ params }: Props) {
  const { slug } = await params, d = await getGuide(slug);
  if (!d) notFound();
  const c = d.country;
  const visaTime = (await getCountry(slug))?.visa.time ?? "";
  return (
    <>
      <Hero crumbs={[["/study-abroad", "Study Abroad"], [null, c.name]]} kicker="Country guide" title={`Study in ${c.name}`} lead={d.summary} tint={c.ink}
        stage={<PostcardStage country={c} sub="Study guide" foot="Universities, costs, visas" />} />
      <Toc items={[["intro", "Overview"], ["universities", "Universities"], ["costs", "Costs"], ["scholarships", "Scholarships"], ["life", "Student life"], ["visa", "Visa"], ["faq", "FAQ"]]} />
      <Section id="intro" title={`Why students choose ${c.name}`}>
        <Prose paras={d.intro}>
          <div className="ctas" style={{ marginTop: 24 }}><Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link><Link className="btn btn-s" href={`/countries/${slug}`}>{c.name} visa details</Link></div>
        </Prose>
        <GuideLinks slug={slug} name={c.name} here="guide" />
      </Section>
      <Section id="universities" title="Top universities">
        <UniWall names={d.unis} ink={c.ink} />
        {d.unis.length > 12 && <ul className="unis simple" style={{ "--ink": c.ink, marginTop: 20 } as CSSProperties}>{d.unis.slice(12).map(u => <li key={u} className="rv"><b>{u}</b></li>)}</ul>}
      </Section>
      <Section id="costs" title="Tuition fees and living costs">
        <div className="two"><CostCard lines={d.fees} /><Panel><Ticks items={d.fees} /></Panel></div>
      </Section>
      <Section id="scholarships" title="Scholarships"><Cards items={d.schol.map(title => ({ icon: "award", title }))} /></Section>
      <Section id="life" title="Student life"><Panel><Ticks items={d.life} /></Panel></Section>
      <Section id="visa" title="Visa process">
        <VisaTimeline steps={visaSteps(visaTime)} />
        <div style={{ height: 28 }} />
        <Panel><Ticks items={d.visa} /></Panel>
      </Section>
      <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
      <Cta />
    </>
  );
}
