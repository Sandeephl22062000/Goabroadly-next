"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Loader from "./Loader";
import { trackClicks } from "./Analytics";

// The home page's passport hero (templates/landing.html at /landing.html?embed=hero: only its hero, nothing scrolls in
// the frame) as the first screen of the page, under the shared navbar; the React sections follow it (app/page.tsx).
// The frame tells us its height (the hero is one screen of this window plus its numbers strip), we tell it the window's
// height. The loader covers the screen from the first paint until the frame has loaded (or, at the latest, after
// LOADER_MAX_MS, so a slow script from a CDN can't keep it up). Links in the frame are passed up here so they use the
// Next.js router; its links to sections (#services) scroll this page.
const LOADER_MAX_MS = 15000;

const scrollToHash = hash => {
  const el = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!el) return false;
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  return true;
};

export default function HomeFrame() {
  const ref = useRef(null), sendVh = useRef(() => {});
  const [src, setSrc] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(null);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), LOADER_MAX_MS); return () => clearTimeout(t); }, []);
  const router = useRouter();

  useEffect(() => {
    setSrc("/landing.html?embed=hero");
    const frame = () => ref.current?.contentWindow;
    // the hero is one screen tall: the window's height, sent again when it changes by more than a phone's toolbar
    let sentVh = 0, firstHeight = true;
    const send = force => {
      const h = innerHeight;
      if (!force && Math.abs(h - sentVh) < 120) return;
      sentVh = h; frame()?.postMessage({ ga: "vh", h }, location.origin);
    };
    const onResize = () => send(false);
    sendVh.current = send;
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== frame()) return;
      const d = e.data;
      if (d?.ga === "nav") {
        if (new URL(d.href, location.href).pathname !== location.pathname) dispatchEvent(new Event("ga:navigating"));
        router.push(d.href);
      } else if (d?.ga === "hash") {
        if (scrollToHash(d.hash)) history.pushState(null, "", "/" + d.hash);
      } else if (d?.ga === "height" && d.h > 200) {
        setHeight(Math.ceil(d.h));
        // a deep link (/#service-...) was scrolled to before the hero had its height: go there again once it has
        if (firstHeight) { firstHeight = false; if (location.hash.length > 1) requestAnimationFrame(() => scrollToHash(location.hash)); }
      }
    };
    // the navbar's /#service-<slug> links: the tiles are on this page now
    const onHash = e => { scrollToHash(e.detail); };
    addEventListener("message", onMsg);
    addEventListener("ga:hash", onHash);
    addEventListener("resize", onResize);
    return () => { removeEventListener("message", onMsg); removeEventListener("ga:hash", onHash); removeEventListener("resize", onResize); };
  }, [router]);

  return (
    <div className="home-hero" style={height ? { height } : undefined}>
      {src && <iframe ref={ref} className="home-frame" src={src} title="GoAbroadly home: your journey passport"
        onLoad={() => {
          setLoaded(true); sendVh.current(true);
          // the hero's buttons are in the frame (same origin): count their clicks as the page's own
          try { ref.current?.contentDocument?.addEventListener("click", e => trackClicks(e, "/"), true); } catch { /* not reachable */ }
        }} />}
      <Loader full done={loaded} />
    </div>
  );
}
