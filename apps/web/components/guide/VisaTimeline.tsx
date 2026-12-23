"use client";
import { useEffect, useRef } from "react";

export type TimelineStep = { name: string; time: string; text: string };

const isTodo = (v: string) => v.includes("TODO_");

/**
 * The visa timeline strip on the country and study guide pages: five stamps (Profile, Offer, Funds, Visa filing,
 * Decision) that light up one after another (GSAP, 80 ms apart) when the strip scrolls into view. The lit state is
 * the HTML default, so without script, with reduced motion or before GSAP loads, every stamp is simply shown.
 */
export default function VisaTimeline({ steps }: { steps: TimelineStep[] }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true, kill = () => {};
    import("@/lib/client/gsap").then(({ getGsap }) => {
      if (!alive) return;
      const { gsap, ScrollTrigger } = getGsap();
      const stamps = el.querySelectorAll(".vt-stamp"), fill = el.querySelector(".vt-fill");
      // already past it (a deep link, a reload lower down): leave it lit
      if (el.getBoundingClientRect().top < innerHeight * .8) return;
      gsap.set(stamps, { opacity: .28, scale: .82, filter: "grayscale(1)" });
      gsap.set(fill, { scaleX: 0 });
      const st = ScrollTrigger.create({
        trigger: el, start: "top 80%", once: true,
        onEnter: () => {
          gsap.to(stamps, { opacity: 1, scale: 1, filter: "grayscale(0)", duration: .3, stagger: .08, ease: "back.out(2.4)" });
          gsap.to(fill, { scaleX: 1, duration: .08 * stamps.length + .3, ease: "none" });
        },
      });
      kill = () => { st.kill(); gsap.set([...stamps, fill], { clearProps: "all" }); };
    });
    return () => { alive = false; kill(); };
  }, []);
  return (
    <ol className="vt" ref={ref}>
      <i className="vt-line" aria-hidden="true"><i className="vt-fill" /></i>
      {steps.map((s, i) => (
        <li key={s.name}>
          <span className="vt-stamp" aria-hidden="true"><b>{i + 1}</b></span>
          <h3>{s.name}</h3>
          <p className="vt-time">{isTodo(s.time) ? <span className="todo">{s.time}</span> : s.time}</p>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
