import Hero from "@/components/Hero";
import { Cards, Section } from "@/components/Blocks";
import { getLegal } from "@/lib/content-json";

// One legal page (privacy policy, terms, refund policy, ...) from its JSON file in /data/legal. Each has its own
// static route (app/<slug>/page.jsx), so unknown addresses fall through to the site's ordinary 404 page.
export function legalMetadata(slug) {
  const d = getLegal(slug);
  return { title: d.title, description: d.intro };
}

/** @param {{ slug: string }} props */
export default function LegalPage({ slug }) {
  const d = getLegal(slug);
  const nav = [...(d.table ? [["schedule", "Refund schedule"]] : []), ...d.sec.map(([t], i) => [`s${i + 1}`, t])];
  const [head, ...rows] = d.table || [[]];
  return (
    <>
      <Hero solo ctas={false} crumbs={[[null, d.title]]} kicker="Legal" title={d.title} lead={d.intro + (d.meta ? " " + d.meta : "")} />
      {d.cards.length > 0 && <Section id="summary" tight><Cards cols={d.cards.length === 4 ? "c4" : ""} items={d.cards.map(([title, text]) => ({ icon: "shield", title, text }))} /></Section>}
      <section className="sec tight"><div className="wrap legal-grid">
        <ul className="legal-nav">{nav.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul>
        <div className="legal-body">
          {d.table && (
            <section id="schedule"><h2>Refund schedule</h2><div className="tbl-wrap"><table className="tbl">
              <thead><tr>{head.map(x => <th scope="col" key={x}>{x}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody>
            </table></div></section>
          )}
          {d.sec.map(([t, pts], i) => <section id={`s${i + 1}`} key={t}><h2>{t}</h2><ul>{pts.map(p => <li key={p}>{p}</li>)}</ul></section>)}
        </div>
      </div></section>
    </>
  );
}
