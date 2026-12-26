"use client";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { DocStage } from "./Stages";

// The /visa-types hero: three floating islands, one per visa category (a university, office towers, a family home);
// each island's visas circle it and rise in turn into a beam of light (components/three/visaDeskScene.js). Without WebGL 2 the CSS visa file takes over.
export default function VisaDesk({ items }) {
  return (
    <HeroScene items={items} base="/visa-types"
      load={() => import("./three/visaDeskScene").then(m => m.createVisaDesk)}
      fallback={<DocStage name={items[0].name} group={items[0].group} items={["Offer letter", "Academic records", "English test", "Financial proof", "Passport"]} />}
      caption={v => <><Icon name="stamp" className="ln" /><span>Visa file</span><i /><b>{v.name}</b><span className="c">{v.group}</span></>} />
  );
}
