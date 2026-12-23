// Shared blocks of the country page (/countries/[slug]: overview and visa) and the study guide (/study-abroad/[slug]:
// the long guide): the university logo wall, the visa timeline steps, the cost breakdown card and the link block
// between the two pages. Styles: app/guide.css. Nothing here invents a figure: see lib/costs.ts and the TODO markers.
import Link from "next/link";
import type { CSSProperties } from "react";
import { costBreakdown } from "@/lib/costs";
import type { TimelineStep } from "./VisaTimeline";

const TODO = "TODO_CONFIRM";
const Todo = ({ v = TODO }: { v?: string }) => <span className="todo">{v}</span>;

/** "Renowned universities" as a wall of logos: 6 to 12 of them. The logos themselves aren't in the site yet, so each
 *  tile shows the university's initials (TODO_LOGO) in grey, turning to colour and lifting on hover. */
export function UniWall({ names, ink }: { names: string[]; ink: string }) {
  const list = names.slice(0, 12);
  if (list.length < 1) return null;
  const initials = (n: string) => n.replace(/\(.*?\)/g, "").split(/[\s-]+/).filter(w => /^[A-Z]/.test(w) && !/^(Of|The|And|For)$/.test(w)).map(w => w[0]).join("").slice(0, 4) || n.slice(0, 2).toUpperCase();
  return (
    <ul className="uw" style={{ "--ink": ink } as CSSProperties} aria-label="Universities">
      {list.map(n => (
        <li key={n} className="uw-tile">
          <span className="uw-logo" aria-hidden="true">{initials(n)}</span>
          <span className="uw-name">{n}</span>
          <span className="todo uw-todo">TODO_LOGO</span>
        </li>
      ))}
    </ul>
  );
}

/** The five visa steps. Only the decision has a time on the site (the country's typical processing time); the rest are
 *  marked for the team to confirm. */
export function visaSteps(processing: string): TimelineStep[] {
  return [
    { name: "Profile", time: TODO, text: "We review your academics, test scores and budget and shortlist courses that fit." },
    { name: "Offer", time: TODO, text: "You apply with our help and receive an offer from your university." },
    { name: "Funds", time: TODO, text: "You arrange and document the funds the visa asks for." },
    { name: "Visa filing", time: TODO, text: "We check your documents and file the student visa application with you." },
    { name: "Decision", time: processing && processing.length < 40 ? `${processing} (typical processing)` : TODO, text: "The visa office reviews your file and sends its decision." },
  ];
}

/** Tuition, living costs, visa and insurance, with 3D bars that grow once when the card scrolls into view (the .rv
 *  reveal). Only figures from the guide's own fee lines are used; a category without one shows TODO_CONFIRM. */
export function CostCard({ lines, guideHref }: { lines: string[]; guideHref?: string }) {
  const items = costBreakdown(lines);
  return (
    <figure className="cost rv">
      <figcaption>
        <b>Cost breakdown</b>
        <span>Figures from {guideHref ? <Link href={guideHref}>the study guide</Link> : "this guide"}; ranges vary by university and city.</span>
      </figcaption>
      <ul className="cost-bars">
        {items.map((it, i) => (
          <li key={it.key} style={{ "--h": it.share, "--i": i } as CSSProperties} className={it.figure ? "" : "none"}>
            <span className="cost-col" aria-hidden="true"><i className="cost-bar" /></span>
            <b>{it.label}</b>
            <span className="cost-fig">{it.figure ?? <Todo />}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** The two pages of a country, each pointing to the other: visa details on the country page, the full guide on the
 *  study guide. Each page is canonical to itself (see their generateMetadata), so they don't compete. */
export function GuideLinks({ slug, name, here }: { slug: string; name: string; here: "country" | "guide" }) {
  const cards = [
    { key: "country", href: `/countries/${slug}#visa`, title: "Visa details", text: `${name} overview, visa requirements, processing time and careers.` },
    { key: "guide", href: `/study-abroad/${slug}`, title: "Full study guide", text: `Universities, costs, scholarships, student life and the visa process in ${name}.` },
  ];
  return (
    <nav className="gx-links" aria-label={`${name}: overview and study guide`}>
      {cards.map(c => c.key === here
        ? <span key={c.key} className="gx-card here" aria-current="page"><small>You are here</small><b>{c.title}</b><span>{c.text}</span></span>
        : <Link key={c.key} className="gx-card" href={c.href}><small>Also read</small><b>{c.title} →</b><span>{c.text}</span></Link>)}
    </nav>
  );
}
