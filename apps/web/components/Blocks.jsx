// Building blocks shared by every page
import Link from "next/link";
import Icon from "./Icon";
import { STATS, WHY_GA } from "@/lib/site";

/** @param {{ id: string, title?: string, sub?: string, center?: boolean, tight?: boolean, children?: import("react").ReactNode }} props */
export function Section({ id, title, sub, center, tight, children }) {
  return (
    <section className={`sec${tight ? " tight" : ""}`} id={id} aria-labelledby={title ? `h-${id}` : undefined}>
      <div className="wrap">
        {title && <div className={`sec-head${center ? " c" : ""} rv`}><h2 id={`h-${id}`}>{title}</h2>{sub && <p>{sub}</p>}</div>}
        {children}
      </div>
    </section>
  );
}

// items: { icon?, title, text?, href?, tags? }
/** @param {{ items: { icon?: string, title: string, text?: string, href?: string, tags?: string }[], cols?: string }} props */
export function Cards({ items, cols = "" }) {
  return (
    <div className={`cards ${cols}`}>
      {items.map(({ icon, title, text, href, tags }) => {
        const inner = <><span className="shine" />{icon && <span className="ic"><Icon name={icon} /></span>}<h3>{title}</h3>{text && <p>{text}</p>}{href && <span className="more">Learn more</span>}</>;
        return href
          ? <Link key={title} className="card rv" data-tilt data-tags={tags} href={href}>{inner}</Link>
          : <article key={title} className="card rv" data-tilt data-tags={tags}>{inner}</article>;
      })}
    </div>
  );
}

/** @type {(props: { items: string[] }) => import("react").JSX.Element} */
export const Ticks = ({ items }) => <ul className="ticks">{items.map(i => <li key={i}>{i}</li>)}</ul>;
/** @type {(props: { title?: string, children?: import("react").ReactNode }) => import("react").JSX.Element} */
export const Panel = ({ title, children }) => <div className="panel rv">{title && <h3>{title}</h3>}{children}</div>;
/** @type {(props: { paras: string[], children?: import("react").ReactNode }) => import("react").JSX.Element} */
export const Prose = ({ paras, children }) => <div className="prose rv">{paras.map(p => <p key={p}>{p}</p>)}{children}</div>;

/** @param {{ items: [string, string, string[]?][] }} props */
export function Steps({ items }) {
  return (
    <ol className="steps">
      {items.map(([t, p, sub = []]) => (
        <li key={t}><div className="body"><h3>{t}</h3><p>{p}</p>{sub.length > 0 && <div className="sub">{sub.map(x => <span key={x}>{x}</span>)}</div>}</div></li>
      ))}
    </ol>
  );
}

/** @param {{ items: [string, string][] }} props */
export function Faq({ items }) {
  if (!items?.length) return null;
  return (
    <div className="faq">
      {items.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
      <p style={{ marginTop: 8, color: "var(--muted)" }}>Can&apos;t find your answer? <Link className="more" href="/contact">Contact our team</Link></p>
    </div>
  );
}

/** @param {{ items?: (string | undefined)[][], style?: import("react").CSSProperties }} props */
export function Stats({ items = STATS, style }) {
  return (
    <ul className="stats" style={{ "--n": Math.min(items.length, 4), ...style }}>
      {items.map(([n, s, l]) => <li key={l} className="rv" data-tilt><b data-count={n === "2010" ? undefined : n} data-suf={s}>{n === "2010" ? n : Number(n).toLocaleString("en-IN") + s}</b><span>{l}</span></li>)}
    </ul>
  );
}

export const WhyGa = () => <Cards items={WHY_GA.map(([icon, title, text]) => ({ icon, title, text }))} />;

/** @param {{ items: [string, string][] }} props */
export function Toc({ items }) {
  return <nav className="toc" aria-label="On this page"><ul>{items.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul></nav>;
}

/** @param {{ art?: import("react").ReactNode }} props  art: a picture under the buttons (the home page's stamped pass) */
export function Cta({ art } = {}) {
  return (
    <section className={`cta rv${art ? " has-art" : ""}`} aria-labelledby="h-cta"><div className="ring-deco" aria-hidden="true" />
      <span className="kicker">Begin your journey</span>
      <h2 id="h-cta">Ready to Start Your Global Education Journey?</h2>
      <p>Take the first step toward your dream university. Get a free profile assessment and a personalised roadmap from our expert counsellors.</p>
      <div className="ctas"><Link className="btn btn-p" href="/free-assessment">Get Free Assessment</Link><Link className="btn btn-s" href="/contact">Speak to a Counselor</Link></div>
      {art}
    </section>
  );
}
