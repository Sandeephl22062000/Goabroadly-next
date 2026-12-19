"use client";
import HeroScene from "./HeroScene";
import Icon from "./Icon";
import { TileStage } from "./Stages";

// What hovering the scene names, and where a click on it jumps: the form, and its date and time fields.
const ITEMS = [
  { slug: "book", name: "Your consultation pass" },
  { slug: "pick-date", name: "Choose a date" },
  { slug: "pick-time", name: "Choose a time" },
];

// The /free-assessment hero: a check-in desk with a split-flap departures board, the consultation pass being stamped,
// a desk calendar and an alarm clock that follow the booking form (components/three/checkInScene.js).
// `slots` are the booking form's time slots (set in the admin). Without WebGL 2 the CSS tile takes over.
export default function CheckInDesk({ dests, slots }) {
  return (
    <HeroScene items={ITEMS} base="/free-assessment" flash
      load={() => import("./three/checkInScene").then(m => (canvas, o) => m.createCheckIn(canvas, { ...o, dests, slots }))}
      fallback={<TileStage icon="cap" chips={["Admissions", "Visas", "Universities", "Scholarships"]} />}
      caption={d => <><Icon name="cap" className="ln" /><span>Free consultation</span><i /><b>AMD to {d.code}</b><span className="c">{d.city}</span></>} />
  );
}
