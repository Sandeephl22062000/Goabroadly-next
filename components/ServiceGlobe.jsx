"use client";
import HeroScene from "./HeroScene";
import ServiceOrbit from "./ServiceOrbit";
import { Plane } from "./Icon";

// The /services hero: a WebGL globe with flights from Ahmedabad and the services in orbit
// (components/three/serviceGlobeScene.js). Without WebGL 2 the CSS orbit takes over.
export default function ServiceGlobe({ items }) {
  return (
    <HeroScene items={items} base="/services"
      load={() => import("./three/serviceGlobeScene").then(m => m.createServiceGlobe)}
      fallback={<ServiceOrbit icons={items.map(s => s.icon)} />}
      caption={r => <><Plane /><span>Ahmedabad</span><i /><b>{r.city}</b><span className="c">{r.country}</span></>} />
  );
}
