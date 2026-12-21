"use client";
import { useEffect, useRef } from "react";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { DocStage } from "./Stages";

// The /visa-types hero: the visas as cards on a carousel, each tipped back and stamped in turn
// (components/three/visaDeskScene.js). Without WebGL 2 the CSS visa file takes over. Choosing a category in the
// filter bar (VisaFilter, event "ga:visa-filter") turns the carousel to that category's first card.
export default function VisaDesk({ items }) {
  const scene = useRef(null);
  useEffect(() => {
    const on = e => {
      const i = e.detail === "All" ? 0 : items.findIndex(v => v.group === e.detail);
      if (i >= 0) scene.current?.focus?.(i);
    };
    addEventListener("ga:visa-filter", on);
    return () => removeEventListener("ga:visa-filter", on);
  }, [items]);
  return (
    <HeroScene items={items} base="/visa-types" onScene={s => { scene.current = s; }}
      load={() => import("./three/visaDeskScene").then(m => m.createVisaDesk)}
      fallback={<DocStage name={items[0].name} group={items[0].group} items={["Offer letter", "Academic records", "English test", "Financial proof", "Passport"]} />}
      caption={v => <><Icon name="stamp" className="ln" /><span>Visa file</span><i /><b>{v.name}</b><span className="c">{v.group}</span></>} />
  );
}
