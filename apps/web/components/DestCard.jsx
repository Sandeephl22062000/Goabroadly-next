"use client";
import Link from "next/link";
import { useState } from "react";
import LandmarkCanvas from "./LandmarkCanvas";
import { REGION } from "@/lib/site";

// A postcard that turns over on hover, focus or tap; pointing at it turns the /study-abroad hero globe to its country
export default function DestCard({ country, text, links }) {
  const [flip, setFlip] = useState(false);
  const { name, code, lm, ink, region } = country;
  return (
    <div className={`dcard rv${flip ? " flip" : ""}`} data-tags={region} style={{ "--ink": ink }}
      onPointerEnter={() => dispatchEvent(new CustomEvent("ga:globe-focus", { detail: country.slug }))}
      onFocus={() => dispatchEvent(new CustomEvent("ga:globe-focus", { detail: country.slug }))}
      onClick={e => { if (!e.target.closest("a") && !matchMedia("(hover:hover)").matches) setFlip(f => !f); }}>
      <div className="dcard-in">
        <div className="dface front"><LandmarkCanvas lm={lm} ink={ink} /><span className="t">{name}</span><span className="s">{REGION[region]}</span><span className="code" aria-hidden="true">{code}</span></div>
        <div className="dface back"><h3>{name}</h3><p>{text}</p>
          <div className="ctas">{links.map(([href, t], i) => <Link key={href} className={`btn ${i ? "btn-s" : "btn-p"}`} href={href}>{t}</Link>)}</div>
        </div>
      </div>
    </div>
  );
}
