import "../journey.css";
import "./contact.css";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import ContactPost from "@/components/ContactPost";
import { Cta, Section } from "@/components/Blocks";
import { ContactForm } from "@/components/Forms";
import { OpenNow } from "@/components/Live";

export const metadata = { title: "Contact", description: "Contact GoAbroadly about admissions, visas or universities. We reply to every inquiry within 24 hours." };

// /contact: the post-box hero (letters fly in, a reply comes back), then the inquiry form beside the ways to reach us.
// The ids on the cards (call, email, office, hours) are where the hero's tiles jump to.
const WAYS = [
  ["call", "phone", "Phone", "#E2631B", <a key="a" href="tel:+917096177568">+91 70961 77568</a>],
  ["email", "mail", "Email", "#2F5BE0", <a key="a" href="mailto:info@goabroadly.in">info@goabroadly.in</a>],
  ["office", "pin", "Office", "#0F7C86", "Ahmedabad, Gujarat, India"],
  ["hours", "clock", "Hours", "#5B3BD6", <>Monday to Saturday, 9:30 AM to 6:30 PM<OpenNow /></>],
];

export default function Contact() {
  return (
    <div className="svc cx">
      <div className="svc-bar" aria-hidden="true" />
      <Hero crumbs={[[null, "Contact"]]} kicker="Contact" title="Let's talk about your study abroad journey"
        lead="Ask us about admissions, visas or universities. We reply to every inquiry within 24 hours with guidance tailored to your profile."
        ctas={<div className="ctas"><a className="btn btn-p" href="#form">Send an inquiry</a><a className="btn btn-s" href="tel:+917096177568">Call +91 70961 77568</a></div>}
        stage={<ContactPost />}
        facts={[["24 hours", "to reply"], ["Mon to Sat", "9:30 AM to 6:30 PM"], ["Ahmedabad", "Gujarat, India"]]} />
      <Section id="form" title="Send us an inquiry">
        <div className="two">
          <div><ContactForm /></div>
          <ul className="cinfo rv">
            {WAYS.map(([id, icon, label, c, body], i) => (
              <li key={id} id={id} data-tilt style={{ "--c": c, "--i": i }}>
                <span className="ci"><Icon name={icon} /></span><div><small>{label}</small>{body}</div>
              </li>
            ))}
          </ul>
        </div>
      </Section>
      <Cta />
    </div>
  );
}
