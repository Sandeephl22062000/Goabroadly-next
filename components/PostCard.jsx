import Link from "next/link";
import Icon from "./Icon";
import { POST_META } from "@/lib/site";

export default function PostCard({ slug, post }) {
  const m = POST_META[slug];
  return (
    <article className="post rv" data-tilt data-tags={post.cat.toLowerCase().replace(" ", "-")} style={{ "--c": m.color }}>
      <div className="art" aria-hidden="true"><i style={{ "--z": "8px", "--a": "-18deg" }} /><i style={{ "--z": "40px", "--a": "9deg" }} /><Icon name={m.icon} /></div>
      <div className="pb">
        <small>{post.cat} · {post.date}</small><h3>{post.title}</h3><p>{m.excerpt}</p>
        <Link className="more" href={`/blog/${slug}`}>Read more<span className="sr"> about {post.title}</span></Link>
      </div>
    </article>
  );
}
