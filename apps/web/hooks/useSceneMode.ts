"use client";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/client/track";

/**
 * How much 3D a device gets. Every WebGL scene supports all three:
 *  - "full": the whole scene, device pixel ratio up to 1.5
 *  - "lite": phones: fewer particles, no shadows, pixel ratio 1
 *  - "static": no WebGL at all (reduced motion, Save-Data, no WebGL 2, or a phone with 4 or fewer cores): the poster stays
 */
export type SceneMode = "full" | "lite" | "static";

type Nav = Navigator & { connection?: { saveData?: boolean }; userAgentData?: { mobile?: boolean } };

let webgl: boolean | undefined;
/** Whether a WebGL 2 context can be created here (probed once, then the probe context is released). */
export function canWebGL(): boolean {
  if (webgl !== undefined) return webgl;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { webgl = false; }
  return webgl;
}

const cores = () => (typeof navigator === "undefined" ? 8 : navigator.hardwareConcurrency || 4);
const isPhone = () => {
  if ((navigator as Nav).userAgentData?.mobile) return true;
  return matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 768;
};
export const prefersReducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The scene mode for this device, right now. Client only. */
export function detectSceneMode(): SceneMode {
  if (typeof window === "undefined") return "static";
  if (prefersReducedMotion()) return "static";
  if ((navigator as Nav).connection?.saveData) return "static";
  if (!canWebGL()) return "static";
  const phone = isPhone();
  if (phone && cores() <= 4) return "static";
  return phone ? "lite" : "full";
}

/** The highest device pixel ratio a renderer may use in this mode: 1.5, or 1 on lite devices and 4-core machines. */
export function maxPixelRatio(mode: SceneMode = detectSceneMode()): number {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return Math.min(dpr, mode === "lite" || cores() <= 4 ? 1 : 1.5);
}

/**
 * The scene mode, or null during the server render and the first client render (so both render the poster and
 * hydration matches). Follows the reduced-motion setting if the visitor changes it.
 */
export function useSceneMode(): SceneMode | null {
  const [mode, setMode] = useState<SceneMode | null>(null);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const m = detectSceneMode();
      setMode(m);
      trackEvent("scene_mode", { mode: m, path: location.pathname }, `scene_mode:${location.pathname}`);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mode;
}
