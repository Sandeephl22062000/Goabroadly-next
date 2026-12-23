"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import type { Review } from "@/data/reviews";
import { GOOGLE } from "@/data/home";
import { useFlipFocus } from "@/hooks/useFlipFocus";
import { trackEvent } from "@/lib/client/track";

const isUrl = (u: string) => /^https?:\/\//.test(u);
const Stars = ({ n }: { n: number }) => (
  <span className="rw-stars" role="img" aria-label={`Rated ${n} out of 5`}>{"★★★★★".slice(0, Math.round(n))}<i>{"★★★★★".slice(Math.round(n))}</i></span>
);
const mark = (v: string) => (v.includes("TODO_") ? <span className="todo">{v}</span> : v);

/** The Google rating badge (TODO_CONFIRM the numbers; TODO_GOOGLE_URL until the profile link is supplied). */
export function GoogleBadge() {
  const body = <><b>{GOOGLE.rating}</b><Stars n={5} /><span>{GOOGLE.reviews} Google reviews</span><small className="todo">TODO_CONFIRM</small></>;
  return isUrl(GOOGLE.url)
    ? <a className="rw-badge" href={GOOGLE.url} target="_blank" rel="noopener">{body}<span className="sr"> (opens Google in a new tab)</span></a>
    : <p className="rw-badge">{body}<small className="todo">TODO_GOOGLE_URL</small></p>;
}

/**
 * Student reviews from data/reviews.ts. On a desktop with a mouse: a curved carousel in CSS 3D (cards round a ring,
 * the front one full size, the rest smaller and dimmed) that turns every 6 s, pauses on hover and off screen, turns by
 * drag or the arrow buttons, and flips a card on click or Enter to show the course, university and country.
 * Elsewhere (tablets, phones, reduced motion): a row of flat cards that scrolls sideways and snaps.
 */
export default function ReviewWall({ reviews, max = 6 }: { reviews: Review[]; max?: number }) {
  const list = reviews.slice(0, max), n = list.length;
  const [ring, setRing] = useState(false);
  const [front, setFront] = useState(0);              // grows past n: the ring keeps turning the same way
  const [flipped, setFlipped] = useState(-1);
  const [drag, setDrag] = useState(0);                // degrees, while dragging
  const box = useRef<HTMLDivElement>(null);
  const state = useRef({ over: false, seen: false, flipped: -1, down: null as null | { x: number; moved: number } });
  state.current.flipped = flipped;
  const spin = useRef<HTMLUListElement>(null);
  useFlipFocus(spin, flipped);
  const flipTo = (i: number) => { setFlipped(i); if (i >= 0) trackEvent("review_card_flip", { card: i + 1 }); };

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const update = () => setRing(mq.matches && n > 2);
    update(); mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [n]);

  // autoplay, every 6 s, only on screen, not while pointed at, focused or flipped
  useEffect(() => {
    if (!ring) return;
    const el = box.current!, s = state.current;
    const io = new IntersectionObserver(([e]) => { s.seen = !!e?.isIntersecting; });
    io.observe(el);
    const t = setInterval(() => {
      if (!s.seen || s.over || s.down || s.flipped >= 0 || document.hidden || el.contains(document.activeElement)) return;
      setFront(k => k + 1);
    }, 6000);
    return () => { io.disconnect(); clearInterval(t); };
  }, [ring]);

  const step = 360 / Math.max(1, n), idx = ((front % n) + n) % n;
  const go = (d: number) => { setFlipped(-1); setFront(k => k + d); };

  const onDown = (e: RPointerEvent) => { if (e.button || (e.target as HTMLElement).closest("a,button")) return; state.current.down = { x: e.clientX, moved: 0 }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const onMove = (e: RPointerEvent) => { const d = state.current.down; if (!d) return; d.moved = e.clientX - d.x; setDrag(d.moved / 4); };
  const onUp = () => {
    const d = state.current.down; state.current.down = null; setDrag(0);
    if (d && Math.abs(d.moved) > 30) go(-Math.round(d.moved / 4 / step) || (d.moved < 0 ? 1 : -1));
  };

  if (!ring) {
    return (
      <div className="rw rw-flat">
        <ul className="rw-row" aria-label="Student reviews">
          {list.map((r, i) => (
            <li key={i} className="rw-card">
              <Card r={r} />
              <dl className="rw-meta"><div><dt>Course</dt><dd>{mark(r.course)}</dd></div><div><dt>University</dt><dd>{mark(r.university)}</dd></div><div><dt>Country</dt><dd>{mark(r.country)}</dd></div></dl>
              <Source r={r} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rw rw-ring" ref={box} onPointerEnter={() => { state.current.over = true; }} onPointerLeave={() => { state.current.over = false; }}>
      <div className="rw-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <ul className="rw-spin" ref={spin} aria-label="Student reviews" style={{ "--turn": `${-front * step + drag}deg` } as CSSProperties}>
          {list.map((r, i) => {
            const on = i === idx, flip = flipped === i;
            return (
              <li key={i} className={`rw-card${on ? " front" : ""}${flip ? " flip" : ""}`} style={{ "--a": `${i * step}deg` } as CSSProperties} aria-hidden={!on || undefined} inert={!on || undefined}>
                <div className="rw-in">
                  <button type="button" className="rw-face rw-f" data-flip="front" aria-pressed={flip} aria-label={`${r.name}'s review. Show course, university and country`} onClick={() => flipTo(flip ? -1 : i)} inert={flip || undefined}>
                    <Card r={r} />
                  </button>
                  <div className="rw-face rw-b" data-flip="back" tabIndex={-1} role="region" aria-label={`${r.name}: course, university and country`} inert={!flip || undefined}>
                    <p className="rw-name">{mark(r.name)}</p>
                    <dl className="rw-meta"><div><dt>Course</dt><dd>{mark(r.course)}</dd></div><div><dt>University</dt><dd>{mark(r.university)}</dd></div><div><dt>Country</dt><dd>{mark(r.country)}</dd></div></dl>
                    <Source r={r} />
                    <button type="button" className="rw-back" onClick={() => flipTo(-1)}>Back to the review</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rw-nav">
        <button type="button" className="arrow-btn" onClick={() => go(-1)} aria-label="Previous review">‹</button>
        <p aria-live="polite">{idx + 1} of {n}</p>
        <button type="button" className="arrow-btn" onClick={() => go(1)} aria-label="Next review">›</button>
      </div>
    </div>
  );
}

function Card({ r }: { r: Review }) {
  return (
    <span className="rw-body">
      <Stars n={r.rating} />
      <q>{mark(r.quote)}</q>
      <span className="rw-who">
        {r.photo
          // eslint-disable-next-line @next/next/no-img-element -- a small avatar from /public, sized here
          ? <img src={r.photo} alt="" width={44} height={44} loading="lazy" />
          : <span className="rw-av" aria-hidden="true">{r.placeholder ? "?" : r.name.slice(0, 1)}</span>}
        <span><b>{mark(r.name)}</b><small>Review on {r.source}</small></span>
      </span>
    </span>
  );
}

function Source({ r }: { r: Review }) {
  return isUrl(r.url)
    ? <a className="more" href={r.url} target="_blank" rel="noopener">Read on {r.source}<span className="sr"> (opens in a new tab)</span></a>
    : <p className="rw-src"><span className="todo">{r.url}</span></p>;
}
