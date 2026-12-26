import Link from "next/link";
import Icon, { Plane } from "./Icon";
import { catKey } from "@/lib/site";
import { topicKey } from "@/data/blogTopics";

// A guide as a card: a notebook page with the topic's stamp, and a paper plane that takes off on hover (app/blog/blog.css).
// `feature` makes it the large card; `anchor` gives it the slug as its id, for /blog#slug links.
export default function PostCard({ slug, post, feature = false, anchor = false }) {
  const m = { color: post.color, icon: post.icon };   // each post carries its own colour and icon
  return (
    <article className={`post rv${feature ? " feat" : ""}`} id={anchor ? slug : undefined} data-tilt data-tags={`${catKey(post.cat)}${post.topic ? " " + topicKey(post.topic) : ""}`} style={{ "--c": m.color }}>
      <div className="art" aria-hidden="true">
        <span className="sheet"><span /><span /><span /><span /><span /></span>
        <svg className="trail" viewBox="0 0 320 160" preserveAspectRatio="none"><path d="M-10 136C70 44 170 150 330 30" /></svg>
        <span className="badge"><Icon name={m.icon} /></span>
        <span className="tag">{post.cat}</span>
        <span className="fly"><Plane /></span>
      </div>
      <div className="pb">
        <small>{post.date} · {post.mins} min read</small>
        <h3>{post.title}</h3>
        <p>{post.excerpt}</p>
        <Link className="more" href={`/blog/${slug}`}>Read the guide<span className="sr">: {post.title}</span></Link>
      </div>
    </article>
  );
}
