"use client";
import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/client/track";

/**
 * A boarding pass from Ahmedabad to your dream university, and a rubber stamp (CSS 3D) that comes down on it once
 * when the panel scrolls into view: 280 ms down, a 120 ms settle with a 4 px shake, and a navy mark left behind.
 * With reduced motion the pass is simply shown stamped. Decorative: the panel's heading and buttons say it all.
 */
export default function StampPass() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.classList.add("done"); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect(); el.classList.add("go");
      trackEvent("passport_stamp", { path: location.pathname }, "passport_stamp");
    }, { threshold: .6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="sp" ref={ref} aria-hidden="true">
      <div className="sp-pass">
        <div className="sp-main">
          <p className="sp-top"><span>GoAbroadly</span><span>Boarding pass</span></p>
          <div className="sp-route">
            <div><b>AMD</b><small>Ahmedabad</small></div>
            <svg viewBox="0 0 24 24"><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l5-5" /></svg>
            <div><b>UNI</b><small>Your Dream University</small></div>
          </div>
          <p className="sp-line">Ahmedabad to Your Dream University</p>
        </div>
        <div className="sp-stub"><small>Seat</small><b>You</b><small>Class</small><b>Student</b></div>
        <span className="sp-mark"><small>GoAbroadly</small><b>Approved</b><small>Ahmedabad</small></span>
      </div>
      <div className="sp-stamp">
        <i className="sp-knob" /><i className="sp-neck" /><i className="sp-base" /><i className="sp-face" />
      </div>
    </div>
  );
}
