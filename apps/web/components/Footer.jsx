import Link from "next/link";
import { mailHref, telHref } from "@ga/shared/contact";

const L = items => items.map(([href, t]) => <li key={href}><Link href={href}>{t}</Link></li>);

/** @param {{ services: { slug: string, name: string }[], contact: { phone: string, email: string }, rating: string | null }} props
 *  rating: "4.8 from 40 Google reviews", from the synced Google profile; null (nothing shown) before the first sync */
export default function Footer({ services, contact, rating }) {
  return (
    <footer className="foot">
      <div className="foot-grid">
        <div>
          <p className="foot-logo">
            <img className="lg-d" src="/logo-d.webp" width="480" height="106" alt="GoAbroadly" loading="lazy" />
            <img className="lg-l" src="/logo-l.webp" width="480" height="106" alt="GoAbroadly" loading="lazy" />
          </p>
          <p>End-to-end support for admissions, visas, and everything in between, helping 25,000+ students reach top universities worldwide.</p>
          {rating && <Link className="rating" href="/student-reviews">★ {rating}</Link>}
        </div>
        <div><h3>Quick links</h3><ul>{L([["/", "Home"], ["/about", "About Us"], ["/study-abroad", "Study Abroad Process"], ["/student-reviews", "Student Reviews"], ["/blog", "Blog"], ["/contact", "Contact Us"]])}</ul></div>
        <div><h3>Destinations</h3><ul>{L([["usa", "USA"], ["canada", "Canada"], ["uk", "United Kingdom"], ["australia", "Australia"], ["germany", "Germany"], ["new-zealand", "New Zealand"], ["ireland", "Ireland"], ["singapore", "Singapore"]].map(([s, n]) => [`/countries/${s}`, n]))}</ul></div>
        <div><h3>Our services</h3><ul>{L(services.slice(0, 8).map(s => [`/services#${s.slug}`, s.name]))}</ul></div>
        <div><h3>Get in touch</h3><ul>
          {/* the phone and email set in the admin (Contact details) */}
          <li><a href={telHref(contact.phone)}>{contact.phone}</a></li>
          <li><a href={mailHref(contact.email)}>{contact.email}</a></li>
          <li>304, Shilp Epitome, Sindhubhavan Road, Bodakdev, Ahmedabad - 380059</li>
        </ul></div>
      </div>
      <div className="legal">
        <span>© {new Date().getFullYear()} GoAbroadly.in. All rights reserved.</span>
        <nav aria-label="Legal">
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>
          <Link href="/refund-policy">Refund Policy</Link>
          <Link href="/cookie-policy">Cookie Policy</Link>
        </nav>
      </div>
    </footer>
  );
}
