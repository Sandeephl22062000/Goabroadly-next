"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

// 3D cover-flow of every service. Arrow keys, swipe/drag, buttons, chips and (until you touch it) a slow autoplay.
export default function ServiceDeck({ items, label = "Browse our services", active, onChange, autoplay = true, action }) {
  const n = items.length;
  const [own, setOwn] = useState(0);
  const [auto, setAuto] = useState(autoplay);
  const a = active ?? own;
  const setA = fn => { const next = typeof fn === "function" ? fn(a) : fn; setOwn(next); if (onChange && next !== a) onChange(next); };
  const stage = useRef(null), drag = useRef({ x: null, moved: false });
  const go = d => { setAuto(false); setA(x => (x + d + n) % n); };
  const pick = i => { setAuto(false); setA(i); };
  const off = i => { let o = (((i - a) % n) + n) % n; if (o > n / 2) o -= n; return o; };

  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setA(x => (x + 1) % n), 4200);
    return () => clearInterval(id);
  }, [auto, n, a]);

  const look = e => {
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    stage.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const cur = items[a];

  return (
    <div className="deck rv" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="deck-stage" ref={stage} tabIndex={0} aria-label={`${label}. Use the left and right arrow keys.`}
        onKeyDown={e => { if (e.key === "ArrowRight") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } }}
        onPointerEnter={() => setAuto(false)}
        onPointerMove={e => e.pointerType === "mouse" && look(e)}
        onPointerLeave={() => { stage.current.style.setProperty("--px", 0); stage.current.style.setProperty("--py", 0); }}
        onPointerDown={e => { drag.current = { x: e.clientX, moved: false }; }}
        onPointerUp={e => { const d = drag.current; if (d.x == null) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 50) { d.moved = true; go(dx < 0 ? 1 : -1); } d.x = null; }}
        onClickCapture={e => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; } }}>
        {items.map((it, i) => {
          const o = off(i), ao = Math.abs(o), on = o === 0;
          return (
            <article key={it.slug} className={`dk${on ? " on" : ""}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}
              aria-hidden={on ? undefined : true} style={{ "--o": o, "--ao": ao, zIndex: 20 - ao, visibility: ao > 3 ? "hidden" : "visible" }}
              onClick={() => !on && pick(i)}>
              <span className="dk-glow" />
              <span className="dk-no">{String(i + 1).padStart(2, "0")}</span>
              <span className="dk-ic"><Icon name={it.icon} /></span>
              <h3>{it.title}</h3>
              <p>{it.text}</p>
              {it.href && <Link className="more" href={it.href} tabIndex={on ? 0 : -1}>Explore service</Link>}
              {action && <button type="button" className="more" tabIndex={on ? 0 : -1} onClick={() => action.onClick(i)}>{action.label}</button>}
            </article>
          );
        })}
      </div>
      <div className="deck-bar">
        <button type="button" className="dk-btn" onClick={() => go(-1)} aria-label="Previous"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5" /></svg></button>
        <p className="dk-now" aria-live="polite"><b>{String(a + 1).padStart(2, "0")}</b> / {n} · {cur.title}</p>
        <button type="button" className="dk-btn" onClick={() => go(1)} aria-label="Next"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5" /></svg></button>
      </div>
      <ul className="dk-dots" aria-label="Choose a card">
        {items.map((it, i) => <li key={it.slug}><button type="button" className={i === a ? "on" : ""} aria-label={it.title} aria-current={i === a} onClick={() => pick(i)} /></li>)}
      </ul>
    </div>
  );
}
