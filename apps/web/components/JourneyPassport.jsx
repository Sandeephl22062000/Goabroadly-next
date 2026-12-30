"use client";
import { useEffect, useRef, useState } from "react";
import SceneShell from "./three/SceneShell";
import { prefersReducedMotion } from "@/hooks/useSceneMode";
import { VISA_ANCHOR } from "@/lib/passport";

// The /visa-types hero: the journey passport (components/three/journeyPassportScene.js), one spread per country with
// the visa options we help with there. It opens, stamps a page, turns to the next; drag a page, tap to stamp, or use
// the arrow keys and Enter. Under it, the country on show with links to its visa options further down this page, and a
// button per country. Where no 3D scene runs, the same two pages lie flat (drawn by three/passportArt.js).
//   pages: lib/passport.js passportPages()

/** @param {{ pages: { slug: string, name: string, city: string, code: string, landmark: string, ink: string, visas: string[] }[] }} props */
export default function JourneyPassport({ pages }) {
  const [sel, setSel] = useState(0);
  const [stamped, setStamped] = useState(/** @type {number[]} */ ([]));
  const [say, setSay] = useState("");
  const scene = useRef(/** @type {{ go: (i: number) => void } | null} */ (null));
  const segs = useRef(/** @type {HTMLDivElement | null} */ (null));
  const p = pages[sel];
  const sayPage = i => `${pages[i].city}, ${pages[i].name}. Visa options: ${pages[i].visas.join(", ")}.`;

  const onChange = ({ sel: i, stamped: s, say: words }) => { setSel(i); setStamped(s); if (words) setSay(words); };
  const turnTo = i => {
    if (scene.current) { scene.current.go(i); return; }
    setSel(i); setSay(sayPage(i));                 // the flat pages
  };
  // on phones the country buttons are one scrolling row: keep the one on show in it
  useEffect(() => {
    const row = segs.current, b = /** @type {HTMLElement | undefined} */ (row?.children[sel]);
    if (!row || !b || row.scrollWidth <= row.clientWidth) return;
    const left = b.offsetLeft, right = left + b.offsetWidth;
    if (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth) row.scrollTo({ left: left - (row.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [sel]);
  const stampFlat = () => { if (!stamped.includes(sel)) { setStamped([...stamped, sel]); setSay(`${p.city} stamped.`); } };

  return (
    <div className="jp">
      <SceneShell className="jp-stage" decorative={false}
        poster={<FlatPages pages={pages} sel={sel} stamped={stamped.includes(sel)} onTurn={d => turnTo((sel + d + pages.length) % pages.length)} onStamp={stampFlat} />}
        scene={({ mode, onReady, onFail }) => (
          <PassportCanvas pages={pages} lite={mode === "lite"} onReady={onReady} onFail={onFail} onChange={onChange} handle={scene} />
        )} />
      <div className="jp-bar">
        <p className="jp-now">
          <span className="jp-count">{String(sel + 1).padStart(2, "0")} / {String(pages.length).padStart(2, "0")}</span>
          <b>{p.city}, {p.name}</b>
          <span className="jp-visas">
            {p.visas.map(v => VISA_ANCHOR[v]
              ? <a key={v} href={`#${VISA_ANCHOR[v]}`}>{v}<span className="sr"> visa, explained below</span></a>
              : <span key={v}>{v}</span>)}
          </span>
        </p>
        <div className="jp-segs" ref={segs} role="group" aria-label="Turn the passport to a country">
          {pages.map((q, k) => (
            <button key={q.slug} type="button" aria-pressed={k === sel} className={stamped.includes(k) ? "stamped" : undefined}
              onClick={() => turnTo(k)}>{q.name}</button>
          ))}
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
      aria-label="Your journey passport. Left and right arrow keys turn the pages, Enter stamps the page.">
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
    import("./three/passportArt").then(art => {
      if (!alive || !left.current || !right.current) return;
      art.siteFonts();
      left.current.width = right.current.width = art.PW_PX; left.current.height = right.current.height = art.PH_PX;
      art.drawLeftPage(left.current, pages[sel], sel, pages.length);
      art.drawRightPage(right.current, pages[sel], sel, stamped, "");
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
