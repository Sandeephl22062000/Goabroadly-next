import "../blog.css";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import RichText from "@/components/RichText";
import { Cta, Section, Toc } from "@/components/Blocks";
import PostCard from "@/components/PostCard";
import { ReadBar } from "@/components/Live";
import { getPost, getPosts } from "@/lib/data/blog";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPosts()).map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getPost((await params).slug);
  if (!b) return {};
  const title = b.seoTitle || b.title, description = b.seoDescription || b.excerpt;
  return {
    title, description,
    openGraph: { type: "article", title, description, images: b.ogImage ? [{ url: b.ogImage.url, alt: b.ogImage.alt }] : undefined },
  };
}

export default async function Post({ params }: Props) {
  const { slug } = await params, b = await getPost(slug);
  if (!b) notFound();
  // keep reading: guides from the same journey stage or topic first, then the newest
  const near = (p: { stage: string; cat: string }) => Number(p.stage === b.stage || p.cat === b.cat);
  const others = (await getPosts()).filter(p => p.slug !== slug).sort((a, c) => near(c) - near(a)).slice(0, 3);
  return (
    <>
      <ReadBar />
      <Hero solo ctas={false} crumbs={[["/blog", "Blog"], [null, b.title]]} kicker={`${b.cat} · ${b.date} · ${b.mins} min read`} title={b.title} lead={b.excerpt} tint={b.color} />
      <Toc items={b.sections.map(s => [s.anchor, s.heading.replace(/^\d+\.\s*/, "")])} />
      <Section id="article" tight>
        <article className="article post-body rv" style={{ "--c": b.color } as CSSProperties}>
          {b.intro.map((p, i) => <p key={p} className={i ? undefined : "lede"}>{p}</p>)}
          {b.sections.map(s => (
            <section key={s.anchor} id={s.anchor} aria-labelledby={`h-${s.anchor}`}>
              <h2 id={`h-${s.anchor}`}>{s.heading}</h2>
              <RichText doc={s.body} />
            </section>
          ))}
          <aside className="takeaways" aria-labelledby="h-take">
            <h2 id="h-take"><Icon name="check" />Key takeaways</h2>
            <ul className="ticks">{b.takeaways.map(t => <li key={t}>{t}</li>)}</ul>
          </aside>
          <aside className="help" aria-labelledby="h-help">
            <h2 id="h-help">How GoAbroadly can help</h2>
            <p>Our counsellors can take you through this step with your own documents and deadlines.</p>
            <ul>{b.related.map(([href, t]) => <li key={href}><Link href={href}>{t}<span aria-hidden="true">→</span></Link></li>)}</ul>
            <Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link>
          </aside>
        </article>
      </Section>
      <Section id="more" title="Keep reading">
        <div className="posts">{others.map(p => <PostCard key={p.slug} slug={p.slug} post={p} />)}</div>
      </Section>
      <Cta />
    </>
  );
}
