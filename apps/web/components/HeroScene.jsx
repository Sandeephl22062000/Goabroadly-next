"use client";
import { useEffect, useRef, useState } from "react";

// A WebGL hero stage (ServiceGlobe, VisaDesk). The scene module loads only after the page is interactive, and
// `fallback` takes over when WebGL 2 is missing or the GPU drops the context. The canvas is decoration: every item it
// shows is also a link further down the page, which is where a click on it scrolls to.
//   load: () => Promise<create(canvas, options) => Promise<{ dispose }>>
//   caption: data the scene reports (via onCaption) → JSX for the chip at the top of the stage
//   flash: ring the picked element too (its `.hit` style), as HashFlash does for links
export default function HeroScene({ load, items, fallback, caption, base = "", flash = false }) {
  const canvas = useRef(null), tip = useRef(null);
  const [mode, setMode] = useState("loading");                       // loading → ready, or flat
  const [cap, setCap] = useState(null);
  const [hover, setHover] = useState(-1);

  useEffect(() => {
    let alive = true, scene = null;
    const gl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
    if (!gl) { setMode("flat"); return; }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    load()
      .then(create => alive && create(canvas.current, {
        items, reduced,
        onCaption: c => alive && setCap(c),
        onHover: i => alive && setHover(i),
        onTip: (x, y) => {                                            // keep the label inside the stage
          const t = tip.current; if (!t) return;
          const half = t.offsetWidth / 2 + 6, w = t.parentElement.clientWidth;
          t.style.transform = `translate(${Math.min(w - half, Math.max(half, x))}px, ${y}px)`;
        },
        onPick: slug => {
          const el = document.getElementById(slug);
          if (!el) return;
          history.pushState(null, "", `${base}#${slug}`);
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          if (flash) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
        },
        onLost: () => { if (!alive) return; scene?.dispose(); scene = null; setMode("flat"); },
      }))
      .then(s => { if (!s) return; if (!alive) { s.dispose(); return; } scene = s; setMode("ready"); })
      .catch(err => { console.warn("3D hero unavailable, using the flat version.", err); if (alive) setMode("flat"); });
    return () => { alive = false; scene?.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (mode === "flat") return fallback;
  return (
    <div className={`p3 sx3${mode === "ready" ? " ready" : ""}`} aria-hidden="true">
      <canvas ref={canvas} />
      <div className="sx3-tip" ref={tip} hidden={hover < 0}>{hover >= 0 && <><b>{items[hover].name}</b><i>↓</i></>}</div>
      {cap && mode === "ready" && <p className="sx3-route" key={JSON.stringify(cap)}>{caption(cap)}</p>}
    </div>
  );
}
