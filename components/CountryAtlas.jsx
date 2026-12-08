// The /countries body: every destination as a compact card, four to a row on wide screens, grouped by region in a
// sticky chip rail (SiteEffects highlights the one in view). Each card's window holds a live 3D model of the
// country's landmark (CountryDioramas.jsx), with the postcard drawing underneath as the fallback. Server component:
// every card stays in the HTML, so /countries#slug links just work; the full guide lives on /countries/[slug].
//   regions: [{ key, name, items: [{ slug, name, short, city, code, lm, ink, tag, visa, time, guide, no }] }]
import { Fragment } from "react";
import Link from "next/link";
import LandmarkCanvas from "./LandmarkCanvas";
import CountryDioramas from "./CountryDioramas";
import HashFlash from "./HashFlash";

export default function CountryAtlas({ regions }) {
  const total = regions.reduce((n, r) => n + r.items.length, 0);
  return (
    <div className="ca-wrap">
      <nav className="toc rail" aria-label="Jump to a destination">
        <ul>
          {regions.map(r => (
            <Fragment key={r.key}>
              <li className="lbl">{r.name}</li>
              {r.items.map(c => <li key={c.slug}><a href={`#${c.slug}`}>{c.short}</a></li>)}
            </Fragment>
          ))}
        </ul>
      </nav>

      <section className="sec ca" id="destinations" aria-labelledby="ca-title">
        <div className="ca-in">
          <div className="sec-head rv">
            <span className="kicker">{total} study destinations</span>
            <h2 id="ca-title">Choose your destination</h2>
            <p>Each country has its own visa rules, costs and career paths. Open one for the full guide: visa requirements, universities, careers and FAQs.</p>
          </div>
          <ul className="ca-grid">
            {regions.flatMap(r => r.items.map(c => <li key={c.slug}><Card c={c} region={r.name} total={total} /></li>))}
          </ul>
          <CountryDioramas />
          <HashFlash selector=".cc" />
        </div>
      </section>
    </div>
  );
}

function Card({ c, region, total }) {
  return (
    <article className="cc rv" id={c.slug} style={{ "--ink": c.ink, "--d": `${(c.no - 1) % 4 * .08}s` }} aria-labelledby={`t-${c.slug}`} data-tilt>
      <div className="cc-view">
        <div className="cc-fb"><LandmarkCanvas lm={c.lm} ink={c.ink} /></div>
        <canvas className="cc-3d" data-diorama={c.slug} data-ink={c.ink} aria-hidden="true" />
        <span className="cc-code" aria-hidden="true">{c.code}</span>
        <span className="cc-no" aria-hidden="true">{String(c.no).padStart(2, "0")}<small>/{total}</small></span>
      </div>
      <div className="cc-body">
        <p className="cc-eyebrow">{region} · {c.city}</p>
        <h3 id={`t-${c.slug}`}>{c.name}</h3>
        <p className="cc-tag">{c.tag}</p>
        <dl className="cc-facts">
          <div><dt>Study visa</dt><dd>{c.visa}</dd></div>
          {c.time && <div><dt>Processing</dt><dd>{c.time}</dd></div>}
        </dl>
        <div className="cc-links">
          <Link className="btn btn-p" href={`/countries/${c.slug}`} aria-label={`Explore ${c.name}`}>Explore</Link>
          {c.guide && <Link className="more" href={`/study-abroad/${c.slug}`} aria-label={`${c.name} study guide`}>Study guide</Link>}
        </div>
      </div>
    </article>
  );
}
