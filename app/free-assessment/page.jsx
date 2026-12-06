import Hero from "@/components/Hero";
import { Section } from "@/components/Blocks";
import { AssessmentForm } from "@/components/Forms";

export const metadata = { title: "Free Assessment", description: "Book a free study abroad consultation with GoAbroadly." };

export default function Assessment() {
  return (
    <>
      <Hero solo ctas={false} crumbs={[[null, "Free Assessment"]]} kicker="Free profile assessment" title="Book a free consultation"
        lead="Fill in your details and a senior study abroad advisor will connect with you to map out your university journey."
        facts={[["Free", "no consultancy fees"], ["24 hours", "reply time"], ["98%", "visa success rate"]]} />
      <Section id="book" title="Your details"><AssessmentForm /></Section>
    </>
  );
}
