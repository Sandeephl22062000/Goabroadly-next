import "./home.css";
import type { Metadata } from "next";
import HomeFrame from "@/components/HomeFrame";
import JourneySection from "@/components/JourneySection";
import RouteMap from "@/components/RouteMap";
import EligibilityChecker from "@/components/EligibilityChecker";
import ReviewWall, { GoogleBadge } from "@/components/ReviewWall";
import FaqAccordion from "@/components/FaqAccordion";
import StampPass from "@/components/StampPass";
import WhatsAppButton from "@/components/home/WhatsAppButton";
import { Cta } from "@/components/Blocks";
import { Destinations, HomeSection, PartnerLogos, ProofStats, ServiceTiles } from "@/components/home/HomeSections";
import { getServices } from "@/lib/data/services";
import { getCountries } from "@/lib/data/countries";
import { getHomeFaqs } from "@/lib/data/faqs";
import { JOURNEY_FINAL, JOURNEY_STEPS } from "@/data/home";
import { REVIEWS } from "@/data/reviews";

export const metadata: Metadata = {
  title: { absolute: "GoAbroadly | Trusted Visa Partner For Your Global Dreams" },
  description: "Study, work and PR visa guidance from Ahmedabad. 25,000+ students helped, 98% visa success rate.",
};

// The home page: the hand-built passport hero (templates/landing.html, shown by HomeFrame as one screen), then the
// React sections in order: journey, services, eligibility, destinations, proof, FAQ and the closing call to action.
export default async function Home() {
  const [services, countries, faqs] = await Promise.all([getServices(), getCountries(), getHomeFaqs()]);
  const faqLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map(f => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <div className="home">
      <h1 className="sr">GoAbroadly: Your Journey. Our Expertise. Global Opportunities.</h1>
      <HomeFrame />

      <JourneySection steps={JOURNEY_STEPS} final={JOURNEY_FINAL} map={<RouteMap />} />

      <HomeSection id="services" eyebrow="Services" title="Everything you need, from first chat to first day"
        sub="Twelve services that cover the whole journey. Pick one, or let us handle all of it.">
        <ServiceTiles services={services.map(({ slug, name, icon, intro }) => ({ slug, name, icon, intro }))} />
      </HomeSection>

      <HomeSection id="eligibility" eyebrow="Visa eligibility checker" title="Am I Ready for UK Student Visa?"
        sub="Check your eligibility in just a few steps and take the first step towards your study abroad dream.">
        <EligibilityChecker />
      </HomeSection>

      <HomeSection id="destinations" eyebrow="Destinations" title="Ten countries, one starting point: Ahmedabad"
        sub="The visas each country offers, how long a student visa takes, and where to read more.">
        <Destinations countries={countries} />
      </HomeSection>

      <HomeSection id="proof" eyebrow="Proof" title="Students who flew before you">
        <ProofStats />
        <div className="pr-reviews">
          <GoogleBadge />
          <ReviewWall reviews={REVIEWS} max={6} />
        </div>
        <PartnerLogos />
      </HomeSection>

      {faqs.length > 0 && (
        <HomeSection id="faq" eyebrow="FAQ" title="Frequently asked questions">
          <FaqAccordion items={faqs} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
        </HomeSection>
      )}

      <Cta art={<StampPass />} />
      <WhatsAppButton />
    </div>
  );
}
