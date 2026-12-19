import "../journey.css";
import "./contact.css";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import ContactPost from "@/components/ContactPost";
import { Cta, Section } from "@/components/Blocks";
import { ContactForm } from "@/components/Forms";
import { OpenNow } from "@/components/Live";
import { mailHref, telHref } from "@ga/shared/contact";
import { getContact } from "@/lib/data/contact";
import { getFormChoices } from "@/lib/data/forms";

export const metadata = { title: "Contact", description: "Contact GoAbroadly about admissions, visas or universities. We reply to every inquiry within 24 hours." };

// /contact: the post-box hero (letters fly in, a reply comes back), then the inquiry form beside the ways to reach us.
// The ids on the cards (call, email, office, hours) are where the hero's tiles jump to. The form's countries and services
// are the ones published in the admin.
// the phone and email are the ones set in the admin (Contact details)
const ways = contact => [
  ["call", "phone", "Phone", "#E2631B", <a key="a" href={telHref(contact.phone)}>{contact.phone}</a>],
  ["email", "mail", "Email", "#2F5BE0", <a key="a" href={mailHref(contact.email)}>{contact.email}</a>],
  ["office", "pin", "Office", "#0F7C86", "Ahmedabad, Gujarat, India"],
  ["hours", "clock", "Hours", "#5B3BD6", <>Monday to Saturday, 9:30 AM to 6:30 PM<OpenNow /></>],
];

export default async function Contact() {
  const [{ countries, services }, contact] = await Promise.all([getFormChoices(), getContact()]);
  return (
    <div className="svc cx">
      <div className="svc-bar" aria-hidden="true" />
      <Hero crumbs={[[null, "Contact"]]} kicker="Contact" title="Let's talk about your study abroad journey"
        lead="Ask us about admissions, visas or universities. We reply to every inquiry within 24 hours with guidance tailored to your profile."
        ctas={<div className="ctas"><a className="btn btn-p" href="#form">Send an inquiry</a><a className="btn btn-s" href={telHref(contact.phone)}>Call {contact.phone}</a></div>}
        stage={<ContactPost topics={services} />}
        facts={[["24 hours", "to reply"], ["Mon to Sat", "9:30 AM to 6:30 PM"], ["Ahmedabad", "Gujarat, India"]]} />
      <Section id="form" title="Send us an inquiry">
        <div className="two">
          <div><ContactForm countries={countries} services={services} contact={contact} /></div>
          <ul className="cinfo rv">
            {ways(contact).map(([id, icon, label, c, body], i) => (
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
