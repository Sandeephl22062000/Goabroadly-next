"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSceneMode } from "@/hooks/useSceneMode";
import SceneShell from "./three/SceneShell";
import type { JourneyHandle } from "./three/JourneyGlobe";
import { trackEvent } from "@/lib/client/track";

const JourneyGlobe = dynamic(() => import("./three/JourneyGlobe"), { ssr: false });

type Props = { steps: { title: string; text: string }[]; final: string; map: ReactNode };

/**
 * The home page's journey: four steps from Ahmedabad to departure. In full mode the section is pinned for four
 * screens of scrolling (GSAP ScrollTrigger, scrub 0.6) while the WebGL globe (components/three/journeyGlobeScene.js)
 * plays the route; the text column shows the current step beside a progress rail. In lite and static modes there is
 * no canvas and no pinning: the flat route map (RouteMap, rendered on the server and passed in as `map`) and the four
 * steps as a list that fades in. The steps are real headings and paragraphs in every mode.
 */
export default function JourneySection({ steps, final, map }: Props) {
  const mode = useSceneMode();
  const pinned = mode === "full";
  const [step, setStep] = useState(0);
  const sec = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), copy = useRef<HTMLDivElement>(null);
  const scene = useRef<JourneyHandle | null>(null), progress = useRef(0);

  useEffect(() => {
    if (!pinned) return;
    let alive = true, kill = () => {};
    import("@/lib/client/gsap").then(({ getGsap }) => {
      if (!alive || !sec.current || !pin.current) return;
      const { gsap } = getGsap();
      const state = { p: 0 };
      const tween = gsap.to(state, {
        p: 1, ease: "none",
        scrollTrigger: { trigger: sec.current, pin: pin.current, start: "top 72px", end: "+=400%", scrub: .6, anticipatePin: 1 },
        onUpdate: () => {
          progress.current = state.p;
          scene.current?.setProgress(state.p);
          copy.current?.style.setProperty("--p", state.p.toFixed(3));
          const s = Math.min(steps.length - 1, Math.floor(state.p * steps.length));
          setStep(prev => (prev === s ? prev : s));
          trackEvent("journey_step_view", { step: s + 1, mode: "pinned" }, `journey_step_${s}`);
        },
      });
      kill = () => { tween.scrollTrigger?.kill(true); tween.kill(); };
    });
    return () => { alive = false; kill(); };
  }, [pinned, steps.length]);

  // the list version (lite and static modes): each step counts once, when it scrolls into view
  useEffect(() => {
    if (pinned || !sec.current) return;
    const items = [...sec.current.querySelectorAll<HTMLElement>(".hj-steps > li")];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = items.indexOf(e.target as HTMLElement);
      io.unobserve(e.target);
      trackEvent("journey_step_view", { step: i + 1, mode: "list" }, `journey_step_${i}`);
    }), { threshold: .6 });
    items.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [pinned]);

  const onScene = (s: JourneyHandle | null) => { scene.current = s; s?.setProgress(progress.current); };

  return (
    <section ref={sec} id="journey" className={`hj${pinned ? " pinned" : ""}`} aria-labelledby="hj-title">
      <div className="hj-wrap">
        <div ref={pin} className="hj-pin">
          <div className="hj-stage">
            {pinned
              ? <SceneShell className="hj-shell" poster={map}
                  scene={({ mode: m, onReady, onFail }) => <JourneyGlobe lite={m === "lite"} onReady={onReady} onFail={onFail} onScene={onScene} classic />} />
              : <div className="hj-map rv">{map}</div>}
          </div>
          <div ref={copy} className="hj-copy" style={{ "--p": 0 } as CSSProperties}>
            <span className="eyebrow">Your journey</span>
            <h2 id="hj-title">From Ahmedabad to your dream university</h2>
            <ol className="hj-steps">
              {steps.map((s, i) => (
                <li key={s.title} className={`${pinned ? "" : "rv "}${i === step ? "on" : ""}${i < step ? " done" : ""}`}
                  aria-current={pinned && i === step ? "step" : undefined} style={{ "--i": i } as CSSProperties}>
                  <span className="hj-dot" aria-hidden="true" />
                  <div>
                    <span className="hj-no">Step {i + 1} of {steps.length}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                    {i === steps.length - 1 && <p className="hj-final"><b>{final}</b></p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
