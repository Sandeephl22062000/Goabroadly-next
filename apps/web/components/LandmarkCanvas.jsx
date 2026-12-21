"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { DRAW, drawLandmark, rosette, seeded } from "@/lib/landmarks";
import { POSTERS, POSTER_SIZE } from "@/lib/landmark-posters";

// A paper postcard with the destination's landmark line drawing. Shown as its pre-rendered WebP poster
// (scripts/landmark-posters.mjs); drawn on a canvas only when that landmark and ink have no poster (an ink or landmark
// changed in the admin since the posters were made).
export default function LandmarkCanvas({ lm, ink = "#23469E", alt = "", priority = false }) {
  const key = `lm-${lm}-${String(ink).replace("#", "").toUpperCase()}`;
  if (POSTERS.has(key)) {
    return <Image className="lm-poster" src={`/posters/landmarks/${key}.webp`} alt={alt} width={POSTER_SIZE.width} height={POSTER_SIZE.height}
      sizes="(max-width: 700px) 92vw, 420px" priority={priority} aria-hidden={alt ? undefined : true} />;
  }
  return <DrawnPostcard lm={lm} ink={ink} />;
}

function DrawnPostcard({ lm, ink }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current, r = c.getBoundingClientRect();
    const W = (c.width = Math.round(r.width * 2) || 700), H = (c.height = Math.round(r.height * 2) || 500), g = c.getContext("2d");
    g.fillStyle = "#F6EFDF"; g.fillRect(0, 0, W, H);
    const rnd = seeded(7 + lm * 13); g.globalAlpha = 0.05; g.fillStyle = "#6B5A3A";
    for (let k = 0; k < 900; k++) g.fillRect(rnd() * W, rnd() * H, 1.4, 1.4);
    g.globalAlpha = 1;
    rosette(g, W * 0.74, H * 0.42, H * 0.34, H * 0.055, H * 0.14, ink, 0.16);
    if (lm >= 0 && lm < DRAW.length) {
      const s = Math.min((W / 400) * 0.78, (H / 300) * 0.7);
      drawLandmark(g, lm, W * 0.5 - 200 * s + W * 0.08, H * 0.97 - 300 * s, s, ink, Math.max(2.2, s * 2.6));
    }
  }, [lm, ink]);
  return <canvas ref={ref} aria-hidden="true" />;
}
