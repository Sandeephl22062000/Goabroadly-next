"use client";
import { useEffect, useRef, useState } from "react";
import SceneShell from "./three/SceneShell";
import { prefersReducedMotion } from "@/hooks/useSceneMode";

// A WebGL hero stage (ServiceGlobe, VisaDesk, BlogBook, ContactPost, CheckInDesk) inside the shared SceneShell: the
// scene module loads only once the stage is near the screen, in full or lite mode; `fallback` is the poster until then,
// in static mode, and whenever the GPU drops the context. The canvas is decoration: every item it shows is also a link
// further down the page, which is where a click on it scrolls to.
//   load: () => Promise<create(canvas, options) => Promise<{ dispose, focus? }>>
//   caption: data the scene reports (via onCaption) → JSX for the chip at the top of the stage
//   flash: ring the picked element too (its `.hit` style), as HashFlash does for links
//   onScene: receives the scene's handle once it is ready (and null when it goes), e.g. to call focus(i)
export default function HeroScene({ load, items, fallback, caption, base = "", flash = false, onScene }) {
  return (
    <SceneShell className="p3 sx3" poster={fallback}
      scene={({ mode, onReady, onFail }) => (
        <HeroCanvas load={load} items={items} caption={caption} base={base} flash={flash} lite={mode === "lite"}
          onReady={onReady} onFail={onFail} onScene={onScene} />
      )} />
  );
}

function HeroCanvas({ load, items, caption, base, flash, lite, onReady, onFail, onScene }) {
  const canvas = useRef(null), tip = useRef(null);
  const [ready, setReady] = useState(false);
  const [cap, setCap] = useState(null);
  const [hover, setHover] = useState(-1);
  const cb = useRef({ onReady, onFail, onScene });
  cb.current = { onReady, onFail, onScene };

  useEffect(() => {
    let alive = true, scene = null;
    const fail = () => { if (!alive) return; cb.current.onScene?.(null); scene?.dispose(); scene = null; cb.current.onFail(); };
    load()
      .then(create => alive && create(canvas.current, {
        items, reduced: prefersReducedMotion(), lite,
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
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          if (flash) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
        },
        onLost: fail,
      }))
      .then(s => {
        if (!s) return;
        if (!alive) { s.dispose(); return; }
        scene = s; setReady(true); cb.current.onReady(); cb.current.onScene?.(s);
      })
      .catch(err => { console.warn("3D hero unavailable, using the flat version.", err); fail(); });
    return () => { alive = false; cb.current.onScene?.(null); scene?.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <canvas ref={canvas} />
      <div className="sx3-tip" ref={tip} hidden={hover < 0}>{hover >= 0 && <><b>{items[hover].name}</b><i>↓</i></>}</div>
      {cap && ready && <p className="sx3-route" key={JSON.stringify(cap)}>{caption(cap)}</p>}
    </>
  );
}
