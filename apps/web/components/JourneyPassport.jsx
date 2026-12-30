"use client";
import { useEffect, useRef, useState } from "react";
import SceneShell from "./three/SceneShell";
import { prefersReducedMotion } from "@/hooks/useSceneMode";

// The /visa-types hero: the visa passport (components/three/journeyPassportScene.js), one spread per visa on this page:
// its category, name, summary and emblem, who qualifies, and the documents we prepare. It opens, stamps the visa's
// page, turns to the next; drag a page, tap to stamp, or use the arrow keys and Enter. Under it, the visa on show with
// a link to it further down the page, previous / next, and a button per category. Where no 3D scene runs, the same two
// pages lie flat (drawn by three/passportArt.js).
//   pages: lib/passport.js passportPages()

/** @param {{ pages: { slug: string, name: string, group: string, tag: string, icon: string, ink: string, who: string[], docs: string[] }[] }} props */
export default function JourneyPassport({ pages }) {
  const [sel, setSel] = useState(0);
  const [stamped, setStamped] = useState(/** @type {number[]} */ ([]));
  const [say, setSay] = useState("");
  const scene = useRef(/** @type {{ go: (i: number) => void } | null} */ (null));
  const n = pages.length, p = pages[sel];
  const groups = [...new Set(pages.map(q => q.group))];
  const sayPage = i => `${pages[i].name}, ${pages[i].group.toLowerCase()} visa ${i + 1} of ${n}. ${pages[i].tag}`;

  const onChange = ({ sel: i, stamped: s, say: words }) => { setSel(i); setStamped(s); if (words) setSay(words); };
  const turnTo = i => {
    i = (i + n) % n;
    if (scene.current) { scene.current.go(i); return; }
    setSel(i); setSay(sayPage(i));                 // the flat pages
  };
  const stampFlat = () => { if (!stamped.includes(sel)) { setStamped([...stamped, sel]); setSay(`${p.name} stamped.`); } };

  return (
    <div className="jp">
      <SceneShell className="jp-stage" decorative={false}
        poster={<FlatPages pages={pages} sel={sel} stamped={stamped.includes(sel)} onTurn={d => turnTo(sel + d)} onStamp={stampFlat} />}
        scene={({ mode, onReady, onFail }) => (
          <PassportCanvas pages={pages} lite={mode === "lite"} onReady={onReady} onFail={onFail} onChange={onChange} handle={scene} />
        )} />
      <div className="jp-bar">
        <div className="jp-now">
          <span className="jp-count">{String(sel + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <b>{p.name}{stamped.includes(sel) && <span className="jp-ok"><span aria-hidden="true"> ✓</span><span className="sr"> (stamped)</span></span>}</b>
          <a className="jp-read" href={`#${p.slug}`}>Read about it<span className="sr">: {p.name}</span> <span aria-hidden="true">↓</span></a>
        </div>
        <p className="jp-tag">{p.tag}</p>
        <div className="jp-nav">
          <button type="button" className="jp-step" onClick={() => turnTo(sel - 1)} aria-label="Previous visa">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <div className="jp-segs" role="group" aria-label="Turn the passport to a category">
            {groups.map(gr => (
              <button key={gr} type="button" aria-pressed={p.group === gr} onClick={() => turnTo(pages.findIndex(q => q.group === gr))}>
                {gr} <span className="jp-n">{pages.filter(q => q.group === gr).length}</span>
              </button>
            ))}
          </div>
          <button type="button" className="jp-step" onClick={() => turnTo(sel + 1)} aria-label="Next visa">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      <p className="sr" aria-live="polite">{say}</p>
    </div>
  );
}

function PassportCanvas({ pages, lite, onReady, onFail, onChange, handle }) {
  const stage = useRef(null), canvas = useRef(null);
  const cb = useRef({ onReady, onFail, onChange });
  cb.current = { onReady, onFail, onChange };

  useEffect(() => {
    let alive = true, scene = null;
    const fail = () => { if (!alive) return; handle.current = null; scene?.dispose(); scene = null; cb.current.onFail(); };
    import("./three/journeyPassportScene")
      .then(m => alive && m.createJourneyPassport(canvas.current, {
        stage: stage.current, pages, reduced: prefersReducedMotion(), lite,
        onChange: c => alive && cb.current.onChange(c), onLost: fail,
      }))
      .then(s => {
        if (!s) return;
        if (!alive) { s.dispose(); return; }
        scene = s; handle.current = s; cb.current.onReady();
      })
      .catch(err => { console.warn("3D passport unavailable, using the flat pages.", err); fail(); });
    return () => { alive = false; handle.current = null; scene?.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={stage} className="jp-gl" tabIndex={0} role="group"
      aria-label="Your visa passport. Left and right arrow keys turn the pages, Enter stamps the page.">
      <canvas ref={canvas} aria-hidden="true" />
      <p className="jp-hint" aria-hidden="true">
        <svg viewBox="0 0 30 16"><path d="M2 8h26M7 3 2 8l5 5M23 3l5 5-5 5" /></svg>Drag a page to turn it
      </p>
    </div>
  );
}

/** The two pages of the spread, side by side: tap the left one to turn back, the right one to stamp it. */
function FlatPages({ pages, sel, stamped, onTurn, onStamp }) {
  const left = useRef(null), right = useRef(null);
  useEffect(() => {
    let alive = true;
    import("./three/passportArt").then(async art => {
      await art.loadIcons(pages);
      if (!alive || !left.current || !right.current) return;
      art.siteFonts();
      left.current.width = right.current.width = art.PW_PX; left.current.height = right.current.height = art.PH_PX;
      art.drawLeftPage(left.current, pages[sel], sel, pages.length);
      art.drawRightPage(right.current, pages[sel], sel, stamped);
    });
    return () => { alive = false; };
  }, [pages, sel, stamped]);
  return (
    <div className="jp-flat">
      <canvas ref={left} aria-hidden="true" onClick={() => onTurn(-1)} />
      <canvas ref={right} aria-hidden="true" onClick={onStamp} />
    </div>
  );
}
