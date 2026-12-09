import "../blog.css";
import Link from "next/link";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import { Cta, Section, Toc } from "@/components/Blocks";
import PostCard from "@/components/PostCard";
import { ReadBar } from "@/components/Live";
import { POSTS, POST_META } from "@/lib/site";
import { getPost } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map(slug => ({ slug }));
export async function generateMetadata({ params }) {
  const { slug } = await params, b = getPost(slug);
  return { title: b.title, description: b.excerpt };
}

const List = ({ items, ordered }) => ordered
  ? <ol>{items.map(x => <li key={x}>{x}</li>)}</ol>
  : <ul className="ticks">{items.map(x => <li key={x}>{x}</li>)}</ul>;

export default async function Post({ params }) {
  const { slug } = await params, b = getPost(slug), m = POST_META[slug];
  // keep reading: guides from the same journey stage or topic first, then the newest
  const others = POSTS.filter(x => x !== slug).map(x => ({ x, p: getPost(x) }))
    .sort((a, c) => (c.p.stage === b.stage || c.p.cat === b.cat) - (a.p.stage === b.stage || a.p.cat === b.cat)).slice(0, 3);
  return (
    <>
      <ReadBar />
      <Hero solo ctas={false} crumbs={[["/blog", "Blog"], [null, b.title]]} kicker={`${b.cat} · ${b.date} · ${b.mins} min read`} title={b.title} lead={b.excerpt} tint={m.color} />
      <Toc items={b.sections.map(s => [s.id, s.h.replace(/^\d+\.\s*/, "")])} />
      <Section id="article" tight>
        <article className="article post-body rv" style={{ "--c": m.color }}>
          {b.intro.map((p, i) => <p key={p} className={i ? undefined : "lede"}>{p}</p>)}
          {b.sections.map(s => (
            <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`}>
              <h2 id={`h-${s.id}`}>{s.h}</h2>
              {s.p?.map(p => <p key={p}>{p}</p>)}
              {s.list && <List items={s.list} ordered={s.ordered} />}
              {s.after?.map(p => <p key={p}>{p}</p>)}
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
        <div className="posts">{others.map(({ x, p }) => <PostCard key={x} slug={x} post={p} />)}</div>
      </Section>
      <Cta />
    </>
  );
}
