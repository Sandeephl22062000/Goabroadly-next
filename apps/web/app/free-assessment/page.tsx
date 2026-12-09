import "../journey.css";
import "./assessment.css";
import type { Metadata } from "next";
import Link from "next/link";
import Hero from "@/components/Hero";
import CheckInDesk from "@/components/CheckInDesk";
import { Section } from "@/components/Blocks";
import { AssessmentForm } from "@/components/Forms";
import { getCountries } from "@/lib/data/countries";

export const metadata: Metadata = { title: "Free Assessment", description: "Book a free study abroad consultation with GoAbroadly." };

// /free-assessment: the check-in desk hero (its board flips through our destinations; its pass, calendar and clock follow
// the form below), then the booking form beside the live consultation pass.
export default async function Assessment() {
  const dests = (await getCountries()).map(c => ({ code: c.code, city: c.city, country: c.name }));
  return (
    <div className="svc fa">
      <div className="svc-bar" aria-hidden="true" />
      <Hero crumbs={[[null, "Free Assessment"]]} kicker="Free profile assessment" title="Book a free consultation"
        lead="Fill in your details and a senior study abroad advisor will connect with you to map out your university journey."
        ctas={<div className="ctas"><a className="btn btn-p" href="#book">Fill in your details</a><Link className="btn btn-s" href="/contact">Talk to a counsellor</Link></div>}
        stage={<CheckInDesk dests={dests} />}
        facts={[["Free", "no consultancy fees"], ["24 hours", "reply time"], ["98%", "visa success rate"]]} />
      <Section id="book" title="Your details"><AssessmentForm /></Section>
    </div>
  );
}
