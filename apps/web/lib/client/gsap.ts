"use client";
// GSAP with ScrollTrigger, registered once, on the client only. Import from here (never from "gsap" directly) in client
// components, inside an effect or event handler, so nothing runs during the server render.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let done = false;
export function getGsap() {
  if (!done && typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger); done = true; }
  return { gsap, ScrollTrigger };
}
