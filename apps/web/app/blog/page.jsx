import "../journey.css";
import "./blog.css";
import Link from "next/link";
import Hero from "@/components/Hero";
import BlogBook from "@/components/BlogBook";
import { Cta, Section } from "@/components/Blocks";
import FilterBar from "@/components/FilterBar";
import Icon from "@/components/Icon";
import PostCard from "@/components/PostCard";
import { POSTS, POST_META, POST_CATS, POST_STAGES, catKey } from "@/lib/site";
import { getPost } from "@/lib/data";

export const metadata = { title: "Blog", description: "Study abroad guides from GoAbroadly: choosing a country, budgeting, writing your SOP, getting your student visa and settling in." };

// /blog: the travel-journal hero, a reading path that follows the student journey, then every guide with topic filters.
export default function Blog() {
  const posts = POSTS.map((slug, i) => ({ slug, no: i + 1, ...getPost(slug), ...POST_META[slug] }));
  const minutes = posts.reduce((n, p) => n + p.mins, 0);
  const cats = POST_CATS.filter(c => posts.some(p => p.cat === c));
  return (
    <div className="svc blg">
      <div className="svc-bar" aria-hidden="true" />
      <Hero crumbs={[[null, "Blog"]]} kicker="The GoAbroadly journal" title="Study abroad guides for every step of your journey"
        lead="Practical advice from the GoAbroadly team on choosing a country, managing money, writing your SOP, getting your visa and settling in. Turn the pages of the journal, or pick a guide below."
        ctas={<div className="ctas"><Link className="btn btn-p" href={`/blog/${posts[0].slug}`}>Read the latest guide</Link><Link className="btn btn-s" href="#path">Start at the beginning</Link></div>}
        stage={<BlogBook cats={cats} items={posts.map(({ slug, short, title, cat, stage, excerpt, mins, color, icon, no }) => ({ slug, name: short, title, cat, stage, excerpt, mins, color, icon, no }))} />}
        facts={[[String(posts.length), "guides"], [`${minutes} min`, "of reading"], [String(POST_STAGES.length), "journey stages"]]} />

      <Section id="path" title="Read along your journey" sub="Each guide belongs to a stage of studying abroad. Start where you are now.">
        <ol className="bpath rv">
          {POST_STAGES.map(([name, sub], i) => (
            <li key={name}>
              <span className="bp-no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <b>{name}</b>
              <small>{sub}</small>
              <ul>
                {posts.filter(p => p.stage === name).map(p => (
                  <li key={p.slug}><Link href={`/blog/${p.slug}`} style={{ "--c": p.color }}><Icon name={p.icon} /><span>{p.short}</span></Link></li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="posts" title="All guides" sub="Filter by topic, or start with the newest.">
        <FilterBar target="#posts .post" label="Filter by topic" options={cats.map(c => [catKey(c), c])} />
        <div className="posts blog-grid">
          {posts.map((p, i) => <PostCard key={p.slug} slug={p.slug} post={p} feature={i === 0} anchor />)}
        </div>
      </Section>
      <Cta />
    </div>
  );
}
