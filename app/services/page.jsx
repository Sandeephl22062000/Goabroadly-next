import Hero from "@/components/Hero";
import ServiceOrbit from "@/components/ServiceOrbit";
import ServiceExplorer from "@/components/ServiceExplorer";
import { Cta } from "@/components/Blocks";
import { SERVICES, SVC_ICON } from "@/lib/site";
import { getService } from "@/lib/data";

export const metadata = { title: "Services", description: "Twelve study abroad services from GoAbroadly, from your first profile check to settling into your new city." };

// A colour for each service's 3D scene
const TINTS = ["#2F6BFF", "#7C5CFF", "#FF8A3D", "#12B5A6", "#E5A100", "#2F8BFF", "#E0457B", "#3A5BFF", "#1FAF6B", "#F0642D", "#2FA7E0", "#9B5CF6"];

// The twelve services grouped by where they sit on the journey
const STAGES = [
  ["Plan", "Choose the right path", ["visa-consultation", "university-admission", "scholarship-guidance", "education-loan-assistance"]],
  ["Apply", "Build a strong application", ["sop-writing", "application-assistance", "document-verification"]],
  ["Visa", "Get approved", ["interview-preparation", "visa-filing"]],
  ["Land", "Settle in with confidence", ["travel-assistance", "accommodation-support", "post-landing-services"]],
];

export default function Services() {
  const services = SERVICES.map((slug, i) => ({ ...getService(slug), slug, icon: SVC_ICON[slug], tint: TINTS[i % TINTS.length] }));
  return (
    <>
      <Hero crumbs={[[null, "Services"]]} kicker="Our services" title="Everything you need for a successful study abroad journey"
        lead="Twelve services, from your first profile check to settling into your new city. Pick one, or let us handle the whole journey."
        stage={<ServiceOrbit icons={SERVICES.map(s => SVC_ICON[s])} />}
        facts={[["25,000+", "students helped"], ["4.9", "Google rating"], ["2,000+", "Google reviews"]]} />
      <ServiceExplorer services={services} stages={STAGES} />
      <Cta />
    </>
  );
}
