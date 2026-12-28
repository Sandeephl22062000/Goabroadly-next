import type { Metadata } from "next";
import Hero from "@/components/Hero";
import ServiceGlobe from "@/components/ServiceGlobe";
import Journey from "@/components/Journey";
import { Cta } from "@/components/Blocks";
import { SERVICE_STAGES } from "@ga/shared/constants";
import { formatRating } from "@ga/shared/google-reviews";
import { getServices, type ServiceView } from "@/lib/data/services";
import { getReviewSummary } from "@/lib/data/reviews";

export const metadata: Metadata = { title: "Services", description: "Twelve study abroad services from GoAbroadly, from your first profile check to settling into your new city." };

// the fold under each panel: overview, FAQ and why-us
const More = ({ s }: { s: ServiceView }) => (
  <>
    <div className="sv-ov">
      <h4>How this service helps</h4>
      {s.overview.map(p => <p key={p}>{p}</p>)}
    </div>
    {s.faq.length > 0 && (
      <div className="sv-faq">
        <h4>Good to know</h4>
        {s.faq.map(([q, a]) => <div key={q} className="sv-qa"><b>{q}</b><p>{a}</p></div>)}
      </div>
    )}
    <div className="sv-why sv-wide">
      <h4>Why choose us</h4>
      <ul>{s.why.map(([t, p]) => <li key={t}><b>{t}</b><span>{p}</span></li>)}</ul>
    </div>
  </>
);

export default async function Services() {
  const [services, reviews] = await Promise.all([getServices(), getReviewSummary()]);
  let no = 0; // numbered in journey order
  // the services grouped by where they sit on the journey; a stage with no published service is left out
  const stages = SERVICE_STAGES.map(({ key, name, sub }) => ({
    name, sub,
    items: services
      .filter(s => s.stage === key)
      .sort((a, b) => a.stageOrder - b.stageOrder)
      .map(s => ({
        slug: s.slug, no: ++no, name: s.name, icon: s.icon, tint: s.tint, lead: s.intro,
        listLabel: `What you get with ${s.name}`, list: s.benefits,
        stepsTitle: "How it works", stepsLabel: `How ${s.name} works`, steps: s.steps,
        moreHint: "Overview, why choose us and FAQ", more: <More s={s} />,
      })),
  })).filter(st => st.items.length > 0);
  return (
    <>
      <Hero crumbs={[[null, "Services"]]} kicker="Our services" title="Everything you need for a successful study abroad journey"
        lead="Twelve services, from your first profile check to settling into your new city. Scroll to see them all, or let us handle the whole journey."
        stage={<ServiceGlobe items={stages.flatMap(st => st.items.map(({ slug, name, icon, tint }) => ({ slug, name, icon, tint })))} />}
        facts={[["25,000+", "students helped"], ...(reviews ? [[formatRating(reviews.averageRating), "Google rating"], [reviews.totalReviewCount.toLocaleString("en-IN"), "Google reviews"]] as [string, string][] : [])]} />
      <Journey stages={stages} noun="Service" railLabel="Jump to a service" />
      <Cta />
    </>
  );
}
