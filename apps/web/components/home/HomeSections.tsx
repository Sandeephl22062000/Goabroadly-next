// The home page's React sections under the passport hero (app/page.tsx). Server components; the interactive parts
// (eligibility checker, review wall, FAQ accordion, stamped boarding pass) are client components of their own.
// Tilt and sheen on the cards come from SiteEffects ([data-tilt], fine pointers only, never with reduced motion).
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Icon from "@/components/Icon";
import { REGION } from "@/lib/site";
import type { CountryCard } from "@/lib/data/countries";
import { PASSPORT, PARTNER_LOGOS, PROOF_STATS, PROOF_STATS_TODO, TODO, isTodo } from "@/data/home";

/** A home page section: site padding, an eyebrow and a heading that reveal once on scroll. */
export function HomeSection({ id, eyebrow, title, sub, children, className = "" }: { id: string; eyebrow: string; title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`sec hs ${className}`} id={id} aria-labelledby={`h-${id}`}>
      <div className="wrap">
        <div className="sec-head c rv">
          <span className="eyebrow">{eyebrow}</span>
          <h2 id={`h-${id}`}>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** A value the owner still has to confirm, marked so it can't be mistaken for real content. */
export const Todo = ({ children }: { children: ReactNode }) => <span className="todo">{children}</span>;
const maybeTodo = (v: string) => (isTodo(v) ? <Todo>{v}</Todo> : v);

/** (b) the twelve services as tilt tiles; each answers /#service-<slug> and links to /services#<slug> */
export function ServiceTiles({ services }: { services: { slug: string; name: string; icon: string; intro: string }[] }) {
  return (
    <ul className="st-grid">
      {services.map((s, i) => (
        <li key={s.slug} className="rv" style={{ "--d": `${(i % 4) * 60}ms` } as CSSProperties}>
          <Link className="tilt st-tile" id={`service-${s.slug}`} href={`/services#${s.slug}`} data-tilt>
            <span className="tilt-ic"><Icon name={s.icon} /></span>
            <h3>{s.name}</h3>
            <p>{s.intro}</p>
            <span className="st-go" aria-hidden="true">View service →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** (c) the ten study-abroad destinations as postcards */
export function Destinations({ countries }: { countries: CountryCard[] }) {
  const ten = Object.keys(PASSPORT).map(slug => countries.find(c => c.slug === slug)).filter((c): c is CountryCard => !!c);
  return (
    <ul className="pc-grid">
      {ten.map((c, i) => {
        const p = PASSPORT[c.slug]!;
        const time = c.visaTime && c.visaTime.length <= 24 ? c.visaTime : TODO;
        return (
          <li key={c.slug} className="rv" style={{ "--d": `${(i % 5) * 60}ms` } as CSSProperties}>
            <article className="tilt pc" style={{ "--ink": c.ink } as CSSProperties} data-tilt aria-labelledby={`pc-${c.slug}`}>
              <div className="pc-head">
                <span className="pc-flag" role="img" aria-label={`Flag of ${c.name}`}>{p.flag}</span>
                <div>
                  <h3 id={`pc-${c.slug}`}>{c.name}</h3>
                  <small>{REGION[c.region as keyof typeof REGION]} · {c.city}</small>
                </div>
                <span className="pc-code tilt-ic" aria-hidden="true">{c.code}</span>
              </div>
              <ul className="pc-visas" aria-label={`${c.short} visas`}>{p.visas.map(v => <li key={v}>{v}</li>)}</ul>
              <p className="pc-time"><span>Student visa processing</span><b>{maybeTodo(time)}</b></p>
              <div className="pc-links">
                <Link href={`/countries/${c.slug}`}>Country page<span className="sr"> for {c.name}</span></Link>
                <Link href={`/study-abroad/${c.slug}`}>Study guide<span className="sr"> for {c.name}</span></Link>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

/** (d) the four stat slabs */
export function ProofStats() {
  return (
    <>
      <ul className="ps-grid">
        {PROOF_STATS.map((s, i) => (
          <li key={s.label} className="rv tilt ps" style={{ "--d": `${i * 60}ms` } as CSSProperties} data-tilt>
            <b><span data-count={s.decimals ? s.value.toFixed(s.decimals) : String(s.value)} data-suf={s.suffix}>
              {(s.decimals ? s.value.toFixed(s.decimals) : s.value.toLocaleString("en-IN")) + s.suffix}</span>
              {s.decimals ? <em aria-hidden="true">★</em> : null}</b>
            <span>{s.label}</span>
            {s.note && <small>{s.note}</small>}
          </li>
        ))}
      </ul>
      {PROOF_STATS_TODO && <p className="ps-todo"><Todo>{TODO}: current values of these four numbers</Todo></p>}
    </>
  );
}

/** (d) partner universities: grey placeholders until real logos are supplied */
export function PartnerLogos() {
  return (
    <div className="pl rv">
      <h3 className="pl-h">Partner universities</h3>
      <ul className="pl-row">
        {PARTNER_LOGOS.map(l => (
          <li key={l.name}>
            {/* eslint-disable-next-line @next/next/no-img-element -- placeholders until real logos (then next/image with width and height) */}
            {l.src ? <img src={l.src} alt={l.name} width={160} height={64} loading="lazy" /> : <span className="pl-ph">{l.name}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
