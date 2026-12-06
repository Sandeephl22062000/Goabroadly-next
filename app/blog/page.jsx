import Hero from "@/components/Hero";
import { Cta, Section } from "@/components/Blocks";
import FilterBar from "@/components/FilterBar";
import PostCard from "@/components/PostCard";
import { POSTS } from "@/lib/site";
import { getPost } from "@/lib/data";

export const metadata = { title: "Blog", description: "Study abroad tips and visa guides from GoAbroadly." };

export default function Blog() {
  return (
    <>
      <Hero solo ctas={false} crumbs={[[null, "Blog"]]} kicker="Our expert insights" title="Study abroad tips and visa guides"
        lead="Tips, guides and insights for your study abroad journey from GoAbroadly experts." />
      <Section id="posts" title="Latest articles">
        <FilterBar target="#posts .post" label="Filter by category" options={[["study-tips", "Study Tips"], ["visa-guide", "Visa Guide"]]} />
        <div className="posts">{POSTS.map(p => <PostCard key={p} slug={p} post={getPost(p)} />)}</div>
      </Section>
      <Cta />
    </>
  );
}
