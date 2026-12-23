"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon, { Chevron } from "./Icon";

const FINE = () => typeof window !== "undefined" && matchMedia("(hover:hover) and (pointer:fine)").matches && innerWidth >= 1100;

function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.gaTheme === "light"), []);
  const flip = () => {
    const next = !light, root = document.documentElement;
    if (next) root.dataset.gaTheme = "light"; else delete root.dataset.gaTheme;
    try { localStorage.setItem("ga-theme", next ? "light" : "dark"); } catch (e) {}
    setLight(next);
  };
  return (
    <button type="button" className="theme" onClick={flip} aria-pressed={light} aria-label={light ? "Dark theme" : "Light theme"} title="Light or dark">
      <svg className="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></svg>
      <svg className="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
    </button>
  );
}

export default function Header({ services, visas, countries, regions }) {
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(null);
  const [stuck, setStuck] = useState(false);
  const timer = useRef();
  const navRef = useRef();

  useEffect(() => { setMenu(false); setOpen(null); }, [path]);
  useEffect(() => {
    const f = () => setStuck(scrollY > 24);
    f(); addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; }, [menu]);
  useEffect(() => {
    const out = e => { if (!navRef.current?.contains(e.target)) setOpen(null); };
    const esc = e => { if (e.key === "Escape") { setOpen(null); setMenu(false); } };
    document.addEventListener("click", out); addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", out); removeEventListener("keydown", esc); };
  }, []);

  // On the home page a hash link (/#service-...) scrolls the page without a reload (HomeFrame listens for ga:hash)
  const homeHash = (e, hash) => {
    setOpen(null); setMenu(false);
    if (path !== "/") return;
    e.preventDefault();
    history.pushState(null, "", "/" + hash);
    dispatchEvent(new CustomEvent("ga:hash", { detail: hash }));
  };
  const section = path.split("/")[1] || "home";
  const curOf = { services: "services", "visa-types": "visa", countries: "countries", "study-abroad": "countries" }[section];
  const link = (href, label, key) => (
    <li><Link href={href} aria-current={section === key ? "page" : undefined}>{label}</Link></li>
  );
  // Desktop click on "Services": scroll to the landing section when on the home page, otherwise open /services
  const svcClick = e => {
    if (!FINE()) { setOpen(o => (o === "services" ? null : "services")); return; }
    if (path === "/") homeHash(e, "#services");
    else { setOpen(null); router.push("/services"); }
  };
  const drop = (key, label, cls, children, allHref, allLabel, onLabel) => (
    <li
      onPointerEnter={() => { if (FINE()) { clearTimeout(timer.current); setOpen(key); } }}
      onPointerLeave={() => { if (FINE()) timer.current = setTimeout(() => setOpen(o => (o === key ? null : o)), 180); }}>
      <button type="button" aria-expanded={open === key} aria-controls={"dd-" + key} className={curOf === key ? "cur" : undefined}
        onClick={onLabel || (() => setOpen(o => (o === key ? null : key)))}>{label}<Chevron /></button>
      <div className={`drop ${cls}${open === key ? " open" : ""}`} id={"dd-" + key}>
        {children}
        <Link className="all" href={allHref} onClick={e => allHref.includes("#") && homeHash(e, allHref.slice(1))}>{allLabel}</Link>
      </div>
    </li>
  );

  return (
    <header className={`${stuck || path === "/" ? "stuck" : ""} ${menu ? "solid" : ""}`}>
      <div className="bar">
        <Link className="logo" href="/" aria-label="GoAbroadly home">
          <img className="lg-d" src="/logo-d.webp" width="480" height="106" alt="" loading="lazy" />
          <img className="lg-l" src="/logo-l.webp" width="480" height="106" alt="" loading="lazy" />
        </Link>
        <nav className={`mnav${menu ? " open" : ""}`} id="mnav" aria-label="Main" ref={navRef}>
          <ul>
            {link("/", "Home", "home")}
            {drop("services", "Services", "wide",
              services.map(s => <Link key={s.slug} href={path === "/" ? `/#service-${s.slug}` : `/services#${s.slug}`} onClick={e => { if (path === "/") homeHash(e, `#service-${s.slug}`); else { document.body.style.overflow = ""; setOpen(null); setMenu(false); } }}><Icon name={s.icon} /><span><b>{s.name}</b></span></Link>),
              path === "/" ? "/#services" : "/services", "All 12 services", svcClick)}
            {drop("visa", "Visa Types", "wide",
              Object.entries(visas).map(([g, list]) => (
                <div className="col" key={g}><h4>{g}</h4>{list.map(v => <Link key={v.slug} href={`/visa-types#${v.slug}`} onClick={() => { document.body.style.overflow = ""; setOpen(null); setMenu(false); }}><span><b>{v.name}</b></span></Link>)}</div>
              )), "/visa-types", "All visa types")}
            {drop("countries", "Countries", "wide",
              countries.map(c => (
                <Link key={c.slug} href={`/countries#${c.slug}`} onClick={() => { document.body.style.overflow = ""; setOpen(null); setMenu(false); }}>
                  <span className="code" style={{ color: c.ink }}>{c.code}</span><span><b>{c.name}</b><small>{regions[c.region]}</small></span>
                </Link>
              )), "/countries", "All destinations")}
            {link("/blog", "Blog", "blog")}
            {link("/contact", "Contact", "contact")}
          </ul>
        </nav>
        <ThemeToggle />
        <Link className="pill" href="/free-assessment">Free Assessment</Link>
        <button className="menu" type="button" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="mnav" onClick={() => setMenu(m => !m)}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>
    </header>
  );
}
