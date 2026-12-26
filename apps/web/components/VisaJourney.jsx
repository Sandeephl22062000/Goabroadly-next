// The /visa-types body: every visa on one page, drawn as an open passport. The left page is the identity page
// (photo, name, data fields, machine-readable lines), the right page lists who qualifies and carries the stamp, the
// application process runs underneath as a flight route, and a tear-off strip opens the document checklist and FAQ.
// A sticky chip rail jumps between visas (SiteEffects highlights the one in view). Server component: every visa stays
// in the HTML, so /visa-types#slug links just work.
import Link from "next/link";
import Icon from "./Icon";
import Checklist from "./Checklist";

const mrz = (t, n = 44) => (t.toUpperCase().replace(/[^A-Z0-9]+/g, "<") + "<".repeat(n)).slice(0, n);

export default function VisaJourney({ stages }) {
  const total = stages.reduce((n, st) => n + st.items.length, 0);
  return (
    <div className="vj-wrap">
      <nav className="toc rail" aria-label="Jump to a visa type">
        <ul>
          {stages.flatMap(st => [
            <li key={st.name} className="lbl">{st.name}</li>,
            ...st.items.map(v => <li key={v.slug}><a href={`#${v.slug}`} style={{ "--tint": v.tint }}>{v.name}</a></li>),
          ])}
        </ul>
      </nav>
      <div className="vj">
        {stages.map((st, i) => (
          <section key={st.name} className="vj-cat" aria-labelledby={`cat-${st.name}`}>
            <div className="vj-head rv">
              <span className="vj-no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <span className="kicker">Category {i + 1} of {stages.length}</span>
                <h2 id={`cat-${st.name}`}>{st.name} visas</h2>
                <p>{st.sub}</p>
              </div>
              <span className="vj-count">{st.items.length} visa types</span>
            </div>
            {st.items.map(v => <Spread key={v.slug} v={v} total={total} />)}
          </section>
        ))}
      </div>
    </div>
  );
}

function Spread({ v, total }) {
  const nn = String(v.no).padStart(2, "0");
  return (
    <article className="vp rv" id={v.slug} style={{ "--tint": v.tint, "--n": v.group.length }} aria-labelledby={`t-${v.slug}`} data-tilt>
      <div className="vp-book">
        <div className="vp-page vp-id">
          <p className="vp-band"><span>Visa · {v.group}</span><span>No. {nn} / {total}</span></p>
          <div className="vp-who">
            <span className="vp-photo"><Icon name={v.icon} /></span>
            <div>
              <h3 id={`t-${v.slug}`}>{v.name}</h3>
              <p className="vp-tag">{v.tag}</p>
            </div>
          </div>
          <dl className="vp-fields">
            <div><dt>Category</dt><dd>{v.group}</dd></div>
            <div><dt>Process</dt><dd>{v.steps.length} steps</dd></div>
            <div><dt>Documents</dt><dd>{v.docs.length} to gather</dd></div>
            <div><dt>Criteria</dt><dd>{v.elig.length} to meet</dd></div>
          </dl>
          <div className="vp-cta">
            <Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link>
            <Link className="more" href="/contact">Talk to a counsellor</Link>
          </div>
          <p className="vp-mrz" aria-hidden="true"><span>{mrz("V<IND<" + v.name)}</span><span>{mrz(`GOABROADLY<<${nn}<${v.group}`)}</span></p>
        </div>

        <div className="vp-page vp-elig">
          <h4>Who qualifies</h4>
          <ul aria-label={`Who qualifies for a ${v.name}`}>
            {v.elig.map(([t, p]) => <li key={t}><b>{t}</b><span>{p}</span></li>)}
          </ul>
          <span className="vp-stamp" aria-hidden="true"><small>GoAbroadly</small><b>{v.group}</b><small>Visa · No. {nn}</small></span>
        </div>
      </div>

      <div className="vp-route">
        <h4>Application process</h4>
        <ol aria-label={`How to apply for a ${v.name}`}>
          {v.steps.map(([t, p]) => <li key={t}><b>{t}</b><span>{p}</span></li>)}
        </ol>
      </div>

      <details className="vp-more">
        <summary>
          <span className="vp-tear-ic"><Icon name="check" /></span>
          <span>Your document checklist<small>{v.docs.length} documents to tick off, plus the FAQ</small></span>
          <span className="chev" aria-hidden="true" />
        </summary>
        <div className="vp-more-body">
          <Checklist storageKey={v.slug} items={v.docs} intro="Tick each document as you gather it. Your progress stays in this browser only." />
          {v.faq?.map(([q, a]) => <div key={q} className="vp-qa"><b>{q}</b><p>{a}</p></div>)}
        </div>
      </details>
    </article>
  );
}
