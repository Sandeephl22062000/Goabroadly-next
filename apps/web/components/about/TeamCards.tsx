"use client";
import { useRef, useState } from "react";
import { useFlipFocus } from "@/hooks/useFlipFocus";
import type { Counsellor } from "@/data/team";

const isTodo = (v: string) => v.includes("TODO_");
const Text = ({ v }: { v: string }) => (isTodo(v) ? <span className="todo">{v}</span> : <>{v}</>);

/**
 * "Meet your counsellors" on /about: a card per counsellor that turns over (CSS 3D, 500 ms; a fade with reduced
 * motion) on click, Enter or Space. Front: photo, name and role; back: credentials, languages and destinations.
 * The front is a button, so the cards work from the keyboard; the hidden face is inert. Data: data/team.ts.
 */
export default function TeamCards({ team }: { team: Counsellor[] }) {
  const [open, setOpen] = useState(-1);
  const list = useRef<HTMLUListElement>(null);
  useFlipFocus(list, open);
  return (
    <ul className="tm-grid" ref={list}>
      {team.map((c, i) => {
        const on = open === i, id = `tm-back-${i}`;
        return (
          <li key={i} className={`tm${on ? " flip" : ""}`}>
            <div className="tm-in">
              <button type="button" className="tm-face tm-front" data-flip="front" aria-expanded={on} aria-controls={id} inert={on || undefined}
                onClick={() => setOpen(i)}>
                <span className="tm-photo" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small square portrait; next/image adds nothing here */}
                  {c.photo ? <img src={c.photo} alt="" width={160} height={160} loading="lazy" /> : <svg viewBox="0 0 64 64"><circle cx="32" cy="24" r="12" /><path d="M10 60c2-13 11-20 22-20s20 7 22 20" /></svg>}
                </span>
                <span className="tm-name"><Text v={c.name} /></span>
                <span className="tm-role"><Text v={c.role} /></span>
                <span className="tm-more">Credentials, languages and countries ↻</span>
              </button>
              <div className="tm-face tm-back" data-flip="back" id={id} tabIndex={-1} role="region" aria-label={`About ${c.name}`} inert={!on || undefined}>
                <h3><Text v={c.name} /></h3>
                <h4>Credentials</h4><ul>{c.credentials.map(x => <li key={x}><Text v={x} /></li>)}</ul>
                <h4>Languages</h4><ul>{c.languages.map(x => <li key={x}><Text v={x} /></li>)}</ul>
                <h4>Countries</h4><ul>{c.countries.map(x => <li key={x}><Text v={x} /></li>)}</ul>
                <button type="button" className="tm-back-btn" onClick={() => setOpen(-1)}>Turn back</button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
