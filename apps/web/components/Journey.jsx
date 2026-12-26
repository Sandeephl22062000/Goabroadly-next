// One long page of panels, used by /services (/visa-types has its own layout, VisaJourney.jsx). A sticky chip rail jumps between them (SiteEffects
// highlights the one in view), a progress line runs down the side, and each item is a full panel: a summary, a list,
// a numbered process, plus a fold for the rest. Server component: every item stays in the HTML, so #slug links just work.
//
// stages: [{ name, sub, items: [{ slug, no, name, icon, tint, lead, listLabel, list: [[title, text]],
//           stepsLabel, steps: [[title, text, chips?]], moreHint, more (JSX) }] }]
import { Fragment } from "react";
import Link from "next/link";
import Icon from "./Icon";
import StageRail from "./StageRail";

const stageId = name => "stage-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function Journey({ stages, noun, stageWord = "Stage", railLabel }) {
  const total = stages.reduce((n, st) => n + st.items.length, 0);
  return (
    <div className="jr-wrap">
      <nav className="toc rail" aria-label={railLabel}>
        <ul>
          {stages.map(st => (
            <Fragment key={st.name}>
              <li className="lbl">{st.name}</li>
              {st.items.map(s => <li key={s.slug}><a href={`#${s.slug}`} style={{ "--tint": s.tint }}>{s.name}</a></li>)}
            </Fragment>
          ))}
        </ul>
      </nav>

      <div className="jr-sec">
        <StageRail stages={stages.map(st => ({ id: stageId(st.name), name: st.name }))} />
        <ol className="jr">
          {stages.map((st, i) => (
            <Fragment key={st.name}>
              <li className="jr-stage" id={stageId(st.name)}>
                <div className="sec-head rv">
                  <span className="kicker">{stageWord} {i + 1} of {stages.length}</span>
                  <h2>{st.name}</h2>
                  <p>{st.sub}</p>
                </div>
              </li>
              {st.items.map(s => <Panel key={s.slug} s={s} label={`${st.name} · ${noun} ${s.no} of ${total}`} />)}
            </Fragment>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Panel({ s, label }) {
  return (
    <li className="jr-item">
      <article className="sv tilt rv" id={s.slug} style={{ "--tint": s.tint }} aria-labelledby={`t-${s.slug}`} data-tilt>
        <span className="sv-no" aria-hidden="true">{String(s.no).padStart(2, "0")}</span>

        <header className="sv-head">
          <span className="sv-ic"><Icon name={s.icon} /></span>
          <div>
            <p className="sv-eyebrow">{label}</p>
            <h3 id={`t-${s.slug}`}>{s.name}</h3>
          </div>
        </header>

        <div className="sv-grid">
          <div className="sv-main">
            <p className="sv-lead">{s.lead}</p>
            <ul className="sv-ben" aria-label={s.listLabel}>
              {s.list.map(([t, p]) => <li key={t}><b>{t}</b><span>{p}</span></li>)}
            </ul>
            <div className="sv-cta">
              <Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link>
              <Link className="more" href="/contact">Talk to a counsellor</Link>
            </div>
          </div>

          <aside className="sv-flow" aria-label={s.stepsLabel}>
            <h4>{s.stepsTitle}</h4>
            <ol>
              {s.steps.map(([t, p, sub = []]) => (
                <li key={t}>
                  <b>{t}</b>
                  <p>{p}</p>
                  {sub.length > 0 && <div className="chips">{sub.map(x => <i key={x}>{x}</i>)}</div>}
                </li>
              ))}
            </ol>
          </aside>
        </div>

        <details className="sv-more">
          <summary>
            <span>More about {s.name}<small>{s.moreHint}</small></span>
            <span className="chev" aria-hidden="true" />
          </summary>
          <div className="sv-more-body">{s.more}</div>
        </details>
      </article>
    </li>
  );
}
