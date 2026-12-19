"use client";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { TileStage } from "./Stages";

// The tiles orbiting the post box, and the box itself (the inquiry form). Each slug is an id on the contact page.
const ITEMS = [
  { slug: "call", name: "Call us", icon: "phone", tint: "#E2631B" },
  { slug: "email", name: "Email us", icon: "mail", tint: "#2F5BE0" },
  { slug: "office", name: "Our office", icon: "pin", tint: "#0F7C86" },
  { slug: "hours", name: "Office hours", icon: "clock", tint: "#5B3BD6", clock: true },
  { slug: "form", name: "Send an inquiry", icon: "pen", box: true },
];

// The /contact hero: letters folding into paper planes and flying into the GoAbroadly post box, a reply coming back,
// and the ways to reach us in orbit (components/three/contactPostScene.js). The chip on top is the office's live time.
// The letters' subjects are the services offered in the form below. Without WebGL 2 the CSS tile takes over.
export default function ContactPost({ topics }) {
  return (
    <HeroScene items={ITEMS} base="/contact" flash
      load={() => import("./three/contactPostScene").then(m => (canvas, o) => m.createContactPost(canvas, { ...o, topics: topics.length ? topics : ["Your enquiry"] }))}
      fallback={<TileStage icon="mail" chips={["Admissions", "Visas", "Universities", "Scholarships"]} />}
      caption={s => <><Icon name="clock" className="ln" /><span>Ahmedabad</span><i /><b>{s.time}</b><span className={`c st${s.open ? " on" : ""}`}>{s.open ? "Office open" : "Office closed"}</span></>} />
  );
}
