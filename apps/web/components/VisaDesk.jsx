"use client";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { DocStage } from "./Stages";

// The /visa-types hero: the visas as a fan of glossy cards; each in turn slides out, spins under a light sweep and
// tucks back (components/three/visaDeskScene.js). Without WebGL 2 the CSS visa file takes over.
export default function VisaDesk({ items }) {
  return (
    <HeroScene items={items} base="/visa-types"
      load={() => import("./three/visaDeskScene").then(m => m.createVisaDesk)}
      fallback={<DocStage name={items[0].name} group={items[0].group} items={["Offer letter", "Academic records", "English test", "Financial proof", "Passport"]} />}
      caption={v => <><Icon name="stamp" className="ln" /><span>Visa file</span><i /><b>{v.name}</b><span className="c">{v.group}</span></>} />
  );
}
