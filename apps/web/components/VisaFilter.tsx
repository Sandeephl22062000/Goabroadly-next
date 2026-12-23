"use client";
import { useRef, useState, type CSSProperties } from "react";
import { useFlipFocus } from "@/hooks/useFlipFocus";
import Icon from "./Icon";

export type VisaCard = { slug: string; name: string; group: string; tag: string; icon: string; tint: string; elig: string[]; docs: string[] };

/**
 * Under the /visa-types hero: a filter bar (All, Study, Work, Immigration) and the twelve visas as cards that flip
 * (click or Enter, CSS 3D, 500 ms) to show who qualifies and the documents you need. Choosing a filter fades the
 * other cards out (300 ms) and turns the hero's carousel to the category's first card (event "ga:visa-filter",
 * VisaDesk). Every card links to the full visa further down (/visa-types#slug).
 */
export default function VisaFilter({ groups, items }: { groups: string[]; items: VisaCard[] }) {
  const [group, setGroup] = useState("All");
  const [flipped, setFlipped] = useState<string | null>(null);
  const pick = (g: string) => { setGroup(g); setFlipped(null); dispatchEvent(new CustomEvent("ga:visa-filter", { detail: g })); };
  const shown = items.filter(v => group === "All" || v.group === group);
  const list = useRef<HTMLUListElement>(null);
  useFlipFocus(list, shown.findIndex(v => v.slug === flipped));
  return (
    <section className="vf" aria-labelledby="vf-title">
      <div className="vf-in">
        <div className="vf-head">
          <h2 id="vf-title">Find your visa</h2>
          <div className="vf-bar" role="group" aria-label="Filter visas by category">
            {["All", ...groups].map(g => (
              <button key={g} type="button" aria-pressed={group === g} onClick={() => pick(g)}>{g}</button>
            ))}
          </div>
        </div>
        <p className="sr" aria-live="polite">{shown.length} visa types shown</p>
        <ul className="vf-grid" key={group} ref={list}>
          {shown.map((v, i) => {
            const on = flipped === v.slug;
            return (
              <li key={v.slug} className={`vc${on ? " flip" : ""}`} style={{ "--tint": v.tint, "--k": i } as CSSProperties}>
                <div className="vc-in">
                  <button type="button" className="vc-face vc-front" data-flip="front" aria-pressed={on} onClick={() => setFlipped(on ? null : v.slug)} inert={on || undefined}>
                    <span className="vc-ic"><Icon name={v.icon} /></span>
                    <span className="vc-group">{v.group} visa</span>
                    <span className="vc-name">{v.name}</span>
                    <span className="vc-tag">{v.tag}</span>
                    <span className="vc-turn">Who qualifies and documents <span aria-hidden="true">↻</span></span>
                  </button>
                  <div className="vc-face vc-back" data-flip="back" tabIndex={-1} role="region" aria-label={v.name} inert={!on || undefined}>
                    <h3>{v.name}</h3>
                    <h4>Who qualifies</h4>
                    <ul>{v.elig.map(t => <li key={t}>{t}</li>)}</ul>
                    <h4>Documents you need</h4>
                    <ul>{v.docs.map(t => <li key={t}>{t}</li>)}</ul>
                    <div className="vc-act">
                      <a className="more" href={`#${v.slug}`}>Full details<span className="sr"> of the {v.name}</span></a>
                      <button type="button" className="vc-back-btn" onClick={() => setFlipped(null)}>Turn back</button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
