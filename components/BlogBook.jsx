"use client";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { TileStage } from "./Stages";

// The /blog hero: a travel journal turning through the guides, with paper planes looping round it
// (components/three/blogBookScene.js). Without WebGL 2 the CSS tile with the topics takes over.
export default function BlogBook({ items, cats }) {
  return (
    <HeroScene items={items} base="/blog"
      load={() => import("./three/blogBookScene").then(m => m.createBlogBook)}
      fallback={<TileStage icon="pen" chips={cats} />}
      caption={p => <><Icon name="pen" className="ln" /><span>Reading</span><i /><b>{p.name}</b><span className="c">{p.cat}</span></>} />
  );
}
