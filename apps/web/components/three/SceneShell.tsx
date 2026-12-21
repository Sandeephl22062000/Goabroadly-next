"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSceneMode, type SceneMode } from "@/hooks/useSceneMode";

export type LiveMode = Exclude<SceneMode, "static">;
export type SceneSlot = { mode: LiveMode; onReady: () => void; onFail: () => void };

type Props = {
  /** The static stand-in: same box, so nothing moves when the scene takes over. Shown in static mode, until the scene
   *  is ready, and again if WebGL fails or the GPU drops the context. */
  poster: ReactNode;
  /** The live scene (a next/dynamic component with ssr: false, or a canvas the caller fills). Mounted only once the
   *  shell comes within rootMargin of the viewport, in full or lite mode. */
  scene: (slot: SceneSlot) => ReactNode;
  className?: string;
  style?: CSSProperties;
  rootMargin?: string;
  /** The whole stage is decoration (everything it shows is also in the page as links or text). */
  decorative?: boolean;
};

/** Every WebGL scene sits in one of these: lazy mount near the viewport, a poster until it is ready, and the poster
 *  for good in static mode (see hooks/useSceneMode.ts). The scene itself pauses off screen (components/three/stageGate.js). */
export default function SceneShell({ poster, scene, className = "", style, rootMargin = "200px", decorative = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mode = useSceneMode();
  const [near, setNear] = useState(false);
  const [state, setState] = useState<"poster" | "ready" | "failed">("poster");

  useEffect(() => {
    if (!mode || mode === "static" || near) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [mode, near, rootMargin]);

  const live = near && mode !== null && mode !== "static" && state !== "failed";
  return (
    <div ref={ref} className={`shell${state === "ready" ? " ready" : ""} ${className}`} style={style}
      data-mode={mode ?? "pending"} aria-hidden={decorative || undefined}>
      <div className="shell-poster">{poster}</div>
      {live && scene({ mode, onReady: () => setState("ready"), onFail: () => setState("failed") })}
    </div>
  );
}
