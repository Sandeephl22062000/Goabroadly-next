import Link from "next/link";

const L = items => items.map(([href, t]) => <li key={href}><Link href={href}>{t}</Link></li>);

export default function Footer({ services }) {
  return (
    <footer className="foot">
      <div className="foot-grid">
        <div>
          <p className="foot-logo">
            <img className="lg-d" src="/logo-d.webp" width="480" height="106" alt="GoAbroadly" />
            <img className="lg-l" src="/logo-l.webp" width="480" height="106" alt="GoAbroadly" />
          </p>
          <p>End-to-end support for admissions, visas, and everything in between, helping 25,000+ students reach top universities worldwide.</p>
          <span className="rating">★ 4.9 from 2,000+ Google reviews</span>
        </div>
        <div><h3>Quick links</h3><ul>{L([["/", "Home"], ["/about", "About Us"], ["/study-abroad", "Study Abroad Process"], ["/student-reviews", "Student Reviews"], ["/blog", "Blog"], ["/contact", "Contact Us"]])}</ul></div>
        <div><h3>Destinations</h3><ul>{L([["usa", "USA"], ["canada", "Canada"], ["uk", "United Kingdom"], ["australia", "Australia"], ["germany", "Germany"], ["new-zealand", "New Zealand"], ["ireland", "Ireland"], ["singapore", "Singapore"]].map(([s, n]) => [`/countries/${s}`, n]))}</ul></div>
        <div><h3>Our services</h3><ul>{L(services.slice(0, 8).map(s => [`/services#${s.slug}`, s.name]))}</ul></div>
        <div><h3>Get in touch</h3><ul>
          <li><a href="tel:+916354394156">+91 63543 94156</a></li>
          <li><a href="mailto:saurabh@goabroadly.in">saurabh@goabroadly.in</a></li>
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
