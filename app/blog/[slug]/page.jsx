import Hero from "@/components/Hero";
import { Cta, Section } from "@/components/Blocks";
import PostCard from "@/components/PostCard";
import { ReadBar } from "@/components/Live";
import { POSTS, POST_META } from "@/lib/site";
import { getPost } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map(slug => ({ slug }));
export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: getPost(slug).title, description: POST_META[slug].excerpt };
}

export default async function Post({ params }) {
  const { slug } = await params, b = getPost(slug);
  return (
    <>
      <ReadBar />
      <Hero solo ctas={false} crumbs={[["/blog", "Blog"], [null, b.title]]} kicker={`${b.cat} · ${b.date}`} title={b.title} lead={POST_META[slug].excerpt} tint={POST_META[slug].color} />
      <Section id="article" tight>
        <article className="article rv">
          {b.body.map(p => <p key={p}>{p}</p>)}
          {b.list && <ol>{b.list.map(x => <li key={x}>{x}</li>)}</ol>}
        </article>
      </Section>
      <Section id="more" title="Keep reading">
        <div className="posts">{POSTS.filter(x => x !== slug).map(x => <PostCard key={x} slug={x} post={getPost(x)} />)}</div>
      </Section>
      <Cta />
    </>
  );
}
