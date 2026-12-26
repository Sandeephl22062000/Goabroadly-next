import "../journey.css";
import "./blog.css";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import Hero from "@/components/Hero";
import BlogBook from "@/components/BlogBook";
import { Cta, Section } from "@/components/Blocks";
import FilterBar from "@/components/FilterBar";
import Icon from "@/components/Icon";
import PostCard from "@/components/PostCard";
import { getBlogStages, getPosts } from "@/lib/data/blog";
import { BLOG_TOPICS, topicKey } from "@/data/blogTopics";

export const metadata: Metadata = { title: "Blog", description: "Study abroad guides from GoAbroadly: choosing a country, budgeting, writing your SOP, getting your student visa and settling in." };

// /blog: the travel-journal hero, a reading path that follows the student journey, then every guide with topic filters.
export default async function Blog() {
  const [all, stages] = await Promise.all([getPosts(), getBlogStages()]);
  const posts = all.map((p, i) => ({ ...p, no: i + 1 }));
  const minutes = posts.reduce((n, p) => n + p.mins, 0);
  // the topic chips: Planning, Money, Visa, Life abroad (only those with a guide)
  const topics = BLOG_TOPICS.filter(t => posts.some(p => p.topic === t));
  const latest = posts[0];
  return (
    <div className="svc blg">
      <div className="svc-bar" aria-hidden="true" />
      <Hero crumbs={[[null, "Blog"]]} kicker="The GoAbroadly journal" title="Study abroad guides for every step of your journey"
        lead="Practical advice from the GoAbroadly team on choosing a country, managing money, writing your SOP, getting your visa and settling in. Turn the pages of the journal, or pick a guide below."
        ctas={<div className="ctas">{latest && <Link className="btn btn-p" href={`/blog/${latest.slug}`}>Read the latest guide</Link>}<Link className="btn btn-s" href="#path">Start at the beginning</Link></div>}
        stage={<BlogBook cats={[...topics]} items={posts.map(({ slug, short, title, cat, topic, stage, excerpt, mins, color, icon, no }) => ({ slug, name: short, title, cat, topic, stage, excerpt, mins, color, icon, no }))} />}
        facts={[[String(posts.length), "guides"], [`${minutes} min`, "of reading"], [String(stages.length), "journey stages"]]} />

      <Section id="path" title="Read along your journey" sub="Each guide belongs to a stage of studying abroad. Start where you are now.">
        <ol className="bpath rv">
          {stages.map(([name, sub], i) => (
            <li key={name}>
              <span className="bp-no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <b>{name}</b>
              <small>{sub}</small>
              <ul>
                {posts.filter(p => p.stage === name).map(p => (
                  <li key={p.slug}><Link href={`/blog/${p.slug}`} style={{ "--c": p.color } as CSSProperties}><Icon name={p.icon} /><span>{p.short}</span></Link></li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="posts" title="All guides" sub="Filter by topic, or start with the newest.">
        <FilterBar target="#posts .post" label="Filter by topic" options={topics.map(t => [topicKey(t), t])} fade="#posts .blog-grid" event="ga:topic" />
        <div className="posts blog-grid">
          {posts.map((p, i) => <PostCard key={p.slug} slug={p.slug} post={p} feature={i === 0} anchor />)}
        </div>
      </Section>
      <Cta />
    </div>
  );
}
