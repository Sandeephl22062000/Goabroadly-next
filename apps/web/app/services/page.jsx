import Hero from "@/components/Hero";
import ServiceGlobe from "@/components/ServiceGlobe";
import Journey from "@/components/Journey";
import { Cta } from "@/components/Blocks";
import { SERVICES, SVC_ICON } from "@/lib/site";
import { getService } from "@/lib/data";

export const metadata = { title: "Services", description: "Twelve study abroad services from GoAbroadly, from your first profile check to settling into your new city." };

// A colour for each service's panel (indexed by the service's place in SERVICES, so it never changes)
const TINTS = ["#2F6BFF", "#7C5CFF", "#FF8A3D", "#12B5A6", "#E5A100", "#2F8BFF", "#E0457B", "#3A5BFF", "#1FAF6B", "#F0642D", "#2FA7E0", "#9B5CF6"];

// The twelve services grouped by where they sit on the journey
const STAGES = [
  ["Plan", "Choose the right path", ["visa-consultation", "university-admission", "scholarship-guidance", "education-loan-assistance"]],
  ["Apply", "Build a strong application", ["sop-writing", "application-assistance", "document-verification"]],
  ["Visa", "Get approved", ["interview-preparation", "visa-filing"]],
  ["Land", "Settle in with confidence", ["travel-assistance", "accommodation-support", "post-landing-services"]],
];

// the fold under each panel: overview, FAQ and why-us
const More = ({ s }) => (
  <>
    <div className="sv-ov">
      <h4>How this service helps</h4>
      {s.overview.map(p => <p key={p}>{p}</p>)}
    </div>
    {s.faq?.length > 0 && (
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

export default function Services() {
  let no = 0; // 1 to 12, in journey order
  const stages = STAGES.map(([name, sub, slugs]) => ({
    name, sub,
    items: slugs.map(slug => {
      const s = getService(slug);
      return {
        slug, no: ++no, name: s.name, icon: SVC_ICON[slug], tint: TINTS[SERVICES.indexOf(slug) % TINTS.length], lead: s.intro,
        listLabel: `What you get with ${s.name}`, list: s.benefits,
        stepsTitle: "How it works", stepsLabel: `How ${s.name} works`, steps: s.steps,
        moreHint: "Overview, why choose us and FAQ", more: <More s={s} />,
      };
    }),
  }));
  return (
    <>
      <Hero crumbs={[[null, "Services"]]} kicker="Our services" title="Everything you need for a successful study abroad journey"
        lead="Twelve services, from your first profile check to settling into your new city. Scroll to see them all, or let us handle the whole journey."
        stage={<ServiceGlobe items={stages.flatMap(st => st.items.map(({ slug, name, icon, tint }) => ({ slug, name, icon, tint })))} />}
        facts={[["25,000+", "students helped"], ["4.9", "Google rating"], ["2,000+", "Google reviews"]]} />
      <Journey stages={stages} noun="Service" railLabel="Jump to a service" />
      <Cta />
    </>
  );
}
