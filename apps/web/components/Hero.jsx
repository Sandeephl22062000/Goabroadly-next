import Link from "next/link";
import { Fragment } from "react";

/**
 * @param {{ crumbs?: [string | null, string][], kicker: string, title: string, lead: string, stage?: import("react").ReactNode,
 *   ctas?: boolean | import("react").ReactNode, facts?: [string, string][], tint?: string, solo?: boolean }} props
 */
export default function Hero({ crumbs = [], kicker, title, lead, stage, ctas = true, facts, tint = "#2F6BFF", solo = false }) {
  const buttons = ctas === true
    ? <div className="ctas"><Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link><Link className="btn btn-s" href="/contact">Talk to a counsellor</Link></div>
    : ctas || null;
  return (
    <section className={`ph${solo ? " solo" : ""}`} style={{ "--tint": tint }}>
      <div className="ph-grid">
        <div>
          <ol className="crumbs" aria-label="Breadcrumb">
            <li><Link href="/">Home</Link></li>
            {crumbs.map(([href, t]) => <li key={t} aria-current={href ? undefined : "page"}>{href ? <Link href={href}>{t}</Link> : t}</li>)}
          </ol>
          <span className="kicker">{kicker}</span>
          <h1>{title.split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className="word" style={{ transitionDelay: `${i * 60}ms` }}>{w}</span></Fragment>)}</h1>
          <p className="lead">{lead}</p>
          {buttons}
          {facts && <ul className="facts">{facts.map(([a, b]) => <li key={a}><b>{a}</b>{b}</li>)}</ul>}
        </div>
        {stage}
      </div>
    </section>
  );
}
