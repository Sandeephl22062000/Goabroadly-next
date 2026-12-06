import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import { Cta, Section } from "@/components/Blocks";
import { ContactForm } from "@/components/Forms";
import { OpenNow } from "@/components/Live";

export const metadata = { title: "Contact", description: "Contact GoAbroadly about admissions, visas and universities." };

export default function Contact() {
  return (
    <>
      <Hero solo ctas={false} crumbs={[[null, "Contact"]]} kicker="Contact" title="Let's talk about your study abroad journey"
        lead="Ask us about admissions, visas or universities. We reply to every inquiry within 24 hours with guidance tailored to your profile." />
      <Section id="form" title="Send us an inquiry">
        <div className="two">
          <div><ContactForm /></div>
          <ul className="cinfo rv">
            <li><Icon name="phone" /><div><small>Phone</small><a href="tel:+917096177568">+91 70961 77568</a></div></li>
            <li><Icon name="mail" /><div><small>Email</small><a href="mailto:info@goabroadly.in">info@goabroadly.in</a></div></li>
            <li><Icon name="pin" /><div><small>Office</small>Ahmedabad, Gujarat, India</div></li>
            <li><Icon name="clock" /><div><small>Hours</small>Monday to Saturday, 9:30 AM to 6:30 PM<OpenNow /></div></li>
          </ul>
        </div>
      </Section>
      <Cta />
    </>
  );
}
