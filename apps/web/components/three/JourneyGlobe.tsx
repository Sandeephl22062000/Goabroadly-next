"use client";
import { useEffect, useRef } from "react";

export type JourneyHandle = { setProgress(p: number): void; focus(lat: number, lon: number): void };
export type Place = { name: string; lat: number; lon: number };

type Props = {
  lite: boolean; onReady: () => void; onFail: () => void; onScene: (s: JourneyHandle | null) => void;
  /** the /study-abroad hero: every route to `places` drawn, turned by focus() instead of scroll */
  explore?: boolean; places?: Place[];
  /** every pin orange (the /about hero) */
  orangePins?: boolean;
};

/** The journey globe's canvas (components/three/journeyGlobeScene.js). Loaded with next/dynamic (ssr: false) by
 *  JourneySection (home) and StudyGlobe (/study-abroad, /about) inside a SceneShell; the scene module, and three.js with it, load only when it mounts. */
export default function JourneyGlobe({ lite, onReady, onFail, onScene, explore = false, places, orangePins = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onReady, onFail, onScene });
  cb.current = { onReady, onFail, onScene };

  useEffect(() => {
    let alive = true;
    let scene: (JourneyHandle & { dispose(): void }) | null = null;
    const fail = () => { if (!alive) return; cb.current.onScene(null); scene?.dispose(); scene = null; cb.current.onFail(); };
    import("./journeyGlobeScene")
      .then(m => (alive && canvas.current ? m.createJourneyGlobe(canvas.current, { lite, onLost: fail, explore, orangePins, ...(places ? { places } : {}) }) : null))
      .then(s => {
        if (!s) return;
        if (!alive) { s.dispose(); return; }
        scene = s; cb.current.onScene(s); cb.current.onReady();
      })
      .catch(err => { console.warn("Journey globe unavailable, keeping the map.", err); fail(); });
    return () => { alive = false; cb.current.onScene(null); scene?.dispose(); };
  }, [lite]); // eslint-disable-line react-hooks/exhaustive-deps -- explore, places and orangePins are fixed for a page

  return <canvas ref={canvas} className="hj-gl" aria-hidden="true" />;
}
