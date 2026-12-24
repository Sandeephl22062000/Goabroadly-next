"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import type { ReviewSummary } from "@ga/shared/google-reviews";
import { formatRating } from "@ga/shared/google-reviews";
import type { Review } from "@/data/reviews";
import { useFlipFocus } from "@/hooks/useFlipFocus";
import { trackEvent } from "@/lib/client/track";

const SLOTS = 10, NEAR = 4;

const Stars = ({ n, label = `Rated ${n} out of 5` }: { n: number; label?: string }) => (
  <span className="rw-stars" role="img" aria-label={label}>{"★★★★★".slice(0, Math.round(n))}<i>{"★★★★★".slice(Math.round(n))}</i></span>
);
// "November 2026", as the month the review was posted (the same for every visitor: India time)
const month = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/** The profile's rating and review count, as Google reports them at the last sync, linking to the profile. */
export function GoogleBadge({ summary }: { summary: ReviewSummary }) {
  const rating = formatRating(summary.averageRating), n = summary.totalReviewCount;
  const body = <><b>{rating}</b><Stars n={summary.averageRating} label={`Rated ${rating} out of 5`} /><span>{n.toLocaleString("en-IN")} Google review{n === 1 ? "" : "s"}</span></>;
  return summary.profileUrl
    ? <a className="rw-badge" href={summary.profileUrl} target="_blank" rel="noopener">{body}<span className="sr"> (opens Google in a new tab)</span></a>
    : <p className="rw-badge">{body}</p>;
}

/**
 * The Google reviews (lib/data/reviews.ts). On a desktop with a mouse: a curved carousel in CSS 3D (cards round a ring,
 * the front one full size, the rest smaller and dimmed) that turns every 6 s, pauses on hover and off screen, turns by
 * drag or the arrow buttons, and flips a card on click or Enter to show when it was posted and GoAbroadly's reply.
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

  // up to SLOTS reviews sit round the ring evenly; with more, the ring keeps SLOTS places and shows only the cards
  // within NEAR of the front one, each placed by its distance from the front (so the ring can hold any number)
  const many = n > SLOTS, step = 360 / Math.max(1, many ? SLOTS : n), idx = ((front % n) + n) % n;
  const away = (i: number) => { const d = (((i - idx) % n) + n) % n; return d > n / 2 ? d - n : d; };   // -n/2 … n/2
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
          {list.map(r => (
            <li key={r.id} className="rw-card">
              <Card r={r} />
              <Details r={r} />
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
            const on = i === idx, flip = flipped === i, d = away(i), far = many && Math.abs(d) > NEAR;
            return (
              <li key={r.id} className={`rw-card${on ? " front" : ""}${flip ? " flip" : ""}${far ? " far" : ""}`} style={{ "--a": `${(many ? front + d : i) * step}deg` } as CSSProperties} aria-hidden={!on || undefined} inert={!on || undefined}>
                <div className="rw-in">
                  <button type="button" className="rw-face rw-f" data-flip="front" aria-pressed={flip} aria-label={`${r.name}'s review. Show when it was posted${r.reply ? " and our reply" : ""}`} onClick={() => flipTo(flip ? -1 : i)} inert={flip || undefined}>
                    <Card r={r} />
                  </button>
                  <div className="rw-face rw-b" data-flip="back" tabIndex={-1} role="region" aria-label={`${r.name}: when it was posted${r.reply ? " and our reply" : ""}`} inert={!flip || undefined}>
                    <p className="rw-name">{r.name}</p>
                    <Details r={r} />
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
      <q>{r.quote}</q>
      <span className="rw-who">
        <Avatar r={r} />
        <span><b>{r.name}</b><small>Review on Google</small></span>
      </span>
    </span>
  );
}

/** The reviewer's Google photo, or their initial when there is none or it can't be loaded. */
function Avatar({ r }: { r: Review }) {
  const [broken, setBroken] = useState(false);
  return r.photo && !broken
    // eslint-disable-next-line @next/next/no-img-element -- the reviewer's Google photo, shown as Google serves it
    ? <img src={r.photo} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
    : <span className="rw-av" aria-hidden="true">{r.name.slice(0, 1)}</span>;
}

/** When it was posted, GoAbroadly's reply (if any) and the link to read it on Google. */
function Details({ r }: { r: Review }) {
  return (
    <>
      <p className="rw-date">Posted on Google in {month(r.date)}</p>
      {r.reply && <div className="rw-reply"><b>Reply from GoAbroadly</b><p>{r.reply}</p></div>}
      {r.url && <a className="more" href={r.url} target="_blank" rel="noopener">Read on Google<span className="sr"> (opens in a new tab)</span></a>}
    </>
  );
}
