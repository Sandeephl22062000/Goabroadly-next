"use client";
import Link from "next/link";
import { useId, useState } from "react";

export type CompareCountry = { slug: string; name: string; code: string; region: string; time: string; work: string; guide: boolean };

const MAX = 3;
const val = (v: string) => (v.includes("TODO_") ? <span className="todo">{v}</span> : v);

/**
 * /countries, under the planet: every destination as a plain tile (in the HTML, for search engines and keyboards),
 * each with a Compare checkbox. With two or three ticked, a bar sticks to the bottom of the screen and opens a
 * side-by-side table.
 */
export default function CompareGrid({ countries }: { countries: CompareCountry[] }) {
  const id = useId();
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const toggle = (slug: string) => setPicked(p => {
    const next = p.includes(slug) ? p.filter(s => s !== slug) : p.length < MAX ? [...p, slug] : p;
    if (next.length < 2) setOpen(false);
    return next;
  });
  const chosen = picked.map(s => countries.find(c => c.slug === s)!).filter(Boolean);
  const rows: [string, (c: CompareCountry) => React.ReactNode][] = [
    ["Flight code", c => <>AMD → {c.code}</>],
    ["Region", c => c.region],
    ["Student visa processing", c => val(c.time)],
    ["Post-study work visa", c => val(c.work)],
    ["Read more", c => <><Link href={`/countries/${c.slug}`}>Country page</Link>{c.guide && <> · <Link href={`/study-abroad/${c.slug}`}>Study guide</Link></>}</>],
  ];

  return (
    <section className="cg" id="compare" aria-labelledby={`${id}-t`}>
      <div className="cg-in">
        <div className="sec-head rv">
          <span className="eyebrow">Compare destinations</span>
          <h2 id={`${id}-t`}>Compare destinations</h2>
          <p>Tick two or three countries to see them side by side.</p>
        </div>
        <ul className="cg-grid">
          {countries.map(c => {
            const on = picked.includes(c.slug), full = !on && picked.length >= MAX;
            return (
              <li key={c.slug} className={`cg-tile${on ? " on" : ""}`}>
                <div className="cg-top"><b className="cg-code">{c.code}</b><span>{c.region}</span></div>
                <h3>{c.name}</h3>
                <dl>
                  <div><dt>Student visa processing</dt><dd>{val(c.time)}</dd></div>
                  <div><dt>Post-study work visa</dt><dd>{val(c.work)}</dd></div>
                </dl>
                <div className="cg-links">
                  <Link href={`/countries/${c.slug}`}>Country page<span className="sr"> for {c.name}</span></Link>
                  {c.guide && <Link href={`/study-abroad/${c.slug}`}>Study guide<span className="sr"> for {c.name}</span></Link>}
                </div>
                <label className="cg-check">
                  <input type="checkbox" checked={on} disabled={full} onChange={() => toggle(c.slug)} />
                  <span>Compare<span className="sr"> {c.name}</span></span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="sr" aria-live="polite">{picked.length ? `${picked.length} of ${MAX} picked to compare` : ""}</p>
      </div>

      {chosen.length >= 2 && (
        <div className={`cg-bar${open ? " open" : ""}`} role="region" aria-label="Comparison">
          {open && (
            <div className="cg-table-wrap" id={`${id}-table`}>
              <table className="cg-table">
                <caption className="sr">Side-by-side comparison of {chosen.map(c => c.name).join(", ")}</caption>
                <thead><tr><td />{chosen.map(c => <th key={c.slug} scope="col">{c.name}</th>)}</tr></thead>
                <tbody>{rows.map(([label, cell]) => <tr key={label}><th scope="row">{label}</th>{chosen.map(c => <td key={c.slug}>{cell(c)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
          <div className="cg-bar-in">
            <p><b>{chosen.length}</b> picked: {chosen.map(c => c.name).join(", ")}</p>
            <div className="cg-bar-act">
              <button type="button" className="btn btn-p" aria-expanded={open} aria-controls={`${id}-table`} onClick={() => setOpen(o => !o)}>
                {open ? "Hide comparison" : "Compare side by side"}</button>
              <button type="button" className="btn btn-s" onClick={() => { setPicked([]); setOpen(false); }}>Clear</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
