import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/Hero";
import { PostcardStage } from "@/components/Stages";
import { Cards, Cta, Faq, Panel, Prose, Section, Ticks, Toc } from "@/components/Blocks";
import { getGuide, getGuides } from "@/lib/data/guides";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getGuides()).map(g => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getGuide((await params).slug);
  if (!d) return {};
  const title = d.seoTitle || `Study in ${d.country.name}`, description = d.seoDescription || d.summary;
  return { title, description, openGraph: { title, description, images: d.ogImage ? [{ url: d.ogImage.url, alt: d.ogImage.alt }] : undefined } };
}

export default async function Guide({ params }: Props) {
  const { slug } = await params, d = await getGuide(slug);
  if (!d) notFound();
  const c = d.country;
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
        <ul className="unis simple" style={{ "--ink": c.ink } as CSSProperties}>{d.unis.map(u => <li key={u} className="rv"><b>{u}</b></li>)}</ul>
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
