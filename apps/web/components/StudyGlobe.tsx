"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, type ReactNode } from "react";
import SceneShell from "./three/SceneShell";
import type { JourneyHandle, Place } from "./three/JourneyGlobe";

const JourneyGlobe = dynamic(() => import("./three/JourneyGlobe"), { ssr: false });

/** The event a country card sends when the pointer (or keyboard focus) enters it; detail: the country's slug. */
export const GLOBE_FOCUS = "ga:globe-focus";
const FULL_ONLY = ["full"] as const;

/**
 * The /study-abroad hero (and the /about one, with orange pins and only in full mode): the journey globe (components/three/journeyGlobeScene.js, explore mode) with every route from
 * Ahmedabad to the guides' cities. When a country card below is pointed at, the globe turns to that country in 900 ms.
 * `poster` (the CSS globe) stands in until it loads, in static mode and without WebGL.
 */
export default function StudyGlobe({ places, poster, orangePins = false, fullOnly = false }: {
  places: (Place & { slug: string })[]; poster: ReactNode; orangePins?: boolean;
  /** only in full mode: phones and low-end devices keep the poster */
  fullOnly?: boolean;
}) {
  const scene = useRef<JourneyHandle | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const p = places.find(x => x.slug === (e as CustomEvent<string>).detail);
      if (p) scene.current?.focus(p.lat, p.lon);
    };
    addEventListener(GLOBE_FOCUS, on);
    return () => removeEventListener(GLOBE_FOCUS, on);
  }, [places]);
  return (
    <SceneShell className="p3 sx3" poster={poster} modes={fullOnly ? FULL_ONLY : undefined}
      scene={({ mode, onReady, onFail }) => (
        <JourneyGlobe explore places={places} orangePins={orangePins} lite={mode === "lite"} onReady={onReady} onFail={onFail} onScene={s => { scene.current = s; }} />
      )} />
  );
}
