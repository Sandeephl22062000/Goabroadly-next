"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import ServiceDeck from "./ServiceDeck";
import ServiceStage from "./ServiceStage";
import { Cards, Faq, Prose, Section, Steps, Toc } from "./Blocks";

const WHY_ICONS = ["award", "check", "pin", "coins", "stamp", "file"];

// The single services page: pick a service, and its full detail swaps in below. The choice lives in the URL hash (#sop-writing).
export default function ServiceExplorer({ services, stages }) {
  const [sel, setSel] = useState(0);
  const last = useRef("");
  const slugs = services.map(s => s.slug);
  const toDetail = () => document.getElementById("detail")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  const choose = (i, scroll) => {
    setSel(i); last.current = "#" + slugs[i];
    history.replaceState(null, "", "/services#" + slugs[i]);
    if (scroll) toDetail();
  };

  // follow the hash: deep links, footer/navbar links and the back button
  useEffect(() => {
    const sync = () => {
      const h = location.hash; if (h === last.current) return; last.current = h;
      const i = slugs.indexOf(decodeURIComponent(h.slice(1)));
      if (i >= 0) { setSel(i); setTimeout(toDetail, 120); }
    };
    // links to /services#<slug> (navbar, footer) are handled here instead of by the router, which would jump to the top
    const onClick = e => {
      const a = e.target.closest?.('a[href^="/services#"]'); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const i = slugs.indexOf(a.getAttribute("href").slice("/services#".length)); if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      history.pushState(null, "", "/services#" + slugs[i]); last.current = "#" + slugs[i];
      setSel(i); setTimeout(toDetail, 120);
      dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); // closes the navbar menus
    };
    sync(); addEventListener("hashchange", sync); addEventListener("popstate", sync); document.addEventListener("click", onClick, true);
    return () => { removeEventListener("hashchange", sync); removeEventListener("popstate", sync); document.removeEventListener("click", onClick, true); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { dispatchEvent(new Event("ga:content")); }, [sel]);

  const d = services[sel], n = services.length, prev = services[(sel - 1 + n) % n], next = services[(sel + 1) % n];
  const deckItems = services.map(s => ({ slug: s.slug, icon: s.icon, title: s.name, text: s.intro }));

  return (
    <>
      <Section id="browse" title="Choose a service" sub="Swipe, drag or use the arrow keys, then open the full details.">
        <ServiceDeck items={deckItems} label="Choose a service" active={sel} onChange={i => choose(i, false)} autoplay={false} action={{ label: "See full details", onClick: i => choose(i, true) }} />
      </Section>

      <Section id="journey" title="Where each service fits" sub="Four stages, one team beside you from first call to first week abroad.">
        <div className="phases">
          {stages.map(([name, sub, slugList], i) => (
            <section key={name} className="phase rv" data-tilt aria-labelledby={`ph-${name}`}>
              <span className="shine" />
              <div className="phase-top"><span className="phase-no">{i + 1}</span><div><h3 id={`ph-${name}`}>{name}</h3><p>{sub}</p></div></div>
              <ul>{slugList.map(slug => { const k = slugs.indexOf(slug), s = services[k]; return (
                <li key={slug}><button type="button" className={k === sel ? "cur" : undefined} aria-current={k === sel ? "true" : undefined} onClick={() => choose(k, true)}><span className="ic"><Icon name={s.icon} /></span>{s.name}</button></li>
              ); })}</ul>
            </section>
          ))}
        </div>
      </Section>

      <div className="xp" id="detail" key={d.slug} style={{ "--tint": d.tint }}>
        <section className="xp-head ss" aria-labelledby="h-detail">
          <div className="xp-grid">
            <div>
              <span className="kicker">Service {String(sel + 1).padStart(2, "0")} of {n}</span>
              <h2 id="h-detail">{d.name}</h2>
              <p className="lead">{d.intro}</p>
              <div className="ctas"><Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link><Link className="btn btn-s" href="/contact">Talk to a counsellor</Link></div>
            </div>
            <ServiceStage icon={d.icon} steps={d.steps.map(s => s[0])} />
          </div>
        </section>
        <Toc items={[["overview", "Overview"], ["benefits", "Benefits"], ["process", "Our process"], ["why", "Why us"], ["faq", "FAQ"]]} />
        <Section id="overview" title="How this service helps">
          <div className="ov">
            <Prose paras={d.overview} />
            <div className="ov-vis ss" aria-hidden="true">
              {d.benefits.slice(0, 3).map(([t], i) => <div key={t} className="ov-card" style={{ "--i": i }}><span className="ic"><Icon name={i === 0 ? d.icon : "check"} /></span><b>{t}</b></div>)}
            </div>
          </div>
        </Section>
        <Section id="benefits" title="What you get"><Cards cols="bnf" items={d.benefits.map(([title, text]) => ({ title, text }))} /></Section>
        <Section id="process" title="Our process" sub="Five clear stages, with an expert beside you at each one.">
          <div className="proc">
            <Steps items={d.steps} />
            <aside className="proc-vis ss" aria-hidden="true">
              <div className="proc-ring"><i className="proc-dot" />
                <div className="proc-scene"><div className="tile3"><div className="face" /><div className="face" /><div className="face" /><div className="face"><Icon name={d.icon} /></div></div></div>
              </div>
              <p className="proc-cur">Step <b /> of {d.steps.length}</p>
            </aside>
          </div>
        </Section>
        <Section id="why" title="Why choose us" sub="Swipe, drag or use the arrow keys.">
          <ServiceDeck label="Why choose us" items={d.why.map(([title, text], i) => ({ slug: title, icon: WHY_ICONS[i % WHY_ICONS.length], title, text }))} />
        </Section>
        <Section id="faq" title="Frequently asked questions"><Faq items={d.faq} /></Section>
        <nav className="xp-nav" aria-label="Other services">
          <button type="button" onClick={() => choose((sel - 1 + n) % n, true)}><small>Previous service</small><b>{prev.name}</b></button>
          <button type="button" className="nx" onClick={() => choose((sel + 1) % n, true)}><small>Next service</small><b>{next.name}</b></button>
        </nav>
      </div>
    </>
  );
}
