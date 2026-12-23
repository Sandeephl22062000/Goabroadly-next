"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Loader from "./Loader";
import { trackClicks } from "./Analytics";

// The home page's passport hero (templates/landing.html at /landing.html?embed=hero: only its hero and its scroll tour)
// as the first part of the page, under the shared navbar; the React sections follow it (app/page.tsx). The frame tells
// us its page's height and this wrapper takes that height; the frame itself is one screen tall and sticks to the top
// while the wrapper scrolls past, and we scroll the frame's page by as much, so its animations (the passport closing,
// the page-turning tour on wide screens) play exactly as on the original full-screen page. The loader covers the screen from the first paint until the frame has loaded (or, at the latest, after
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
  const ref = useRef(null), syncRef = useRef(() => {});
  const [src, setSrc] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(null);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), LOADER_MAX_MS); return () => clearTimeout(t); }, []);
  // the hero's height moves every section below it: have their scroll animations (the journey's GSAP ScrollTrigger
  // pin) measure again once it has changed. Triggers made later measure the new height themselves.
  useEffect(() => {
    if (!height) return;
    let live = true;
    import("@/lib/client/gsap").then(({ getGsap }) => { if (live) requestAnimationFrame(() => getGsap().ScrollTrigger.refresh()); });
    return () => { live = false; };
  }, [height]);
  const router = useRouter();

  useEffect(() => {
    setSrc("/landing.html?embed=hero");
    const frame = () => ref.current?.contentWindow;
    // keep the frame's page scrolled by as much as this page has scrolled past the top of the wrapper (in the scroll
    // event itself, so both move in the same frame: the frame's own scroll listeners then draw on their next frame)
    let firstHeight = true;
    const sync = () => {
      const w = frame(), box = ref.current?.parentElement;
      if (!w || !box) return;
      const r = box.getBoundingClientRect();
      const y = Math.round(Math.min(Math.max(0, -r.top), Math.max(0, r.height - innerHeight)));
      if (Math.abs(w.scrollY - y) >= 1) w.scrollTo(0, y);
    };
    const ask = () => sync();
    syncRef.current = ask;
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== frame()) return;
      const d = e.data;
      if (d?.ga === "nav") {
        if (new URL(d.href, location.href).pathname !== location.pathname) dispatchEvent(new Event("ga:navigating"));
        router.push(d.href);
      } else if (d?.ga === "hash") {
        if (scrollToHash(d.hash)) history.pushState(null, "", "/" + d.hash);
      } else if (d?.ga === "height" && d.h > 200) {
        setHeight(Math.ceil(d.h)); ask();
        // a deep link (/#service-...) was scrolled to before the hero had its height: go there again once it has
        if (firstHeight) { firstHeight = false; if (location.hash.length > 1) requestAnimationFrame(() => scrollToHash(location.hash)); }
      }
    };
    // the navbar's /#service-<slug> links: the tiles are on this page now
    const onHash = e => { scrollToHash(e.detail); };
    addEventListener("message", onMsg);
    addEventListener("ga:hash", onHash);
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      removeEventListener("message", onMsg); removeEventListener("ga:hash", onHash);
      removeEventListener("scroll", ask); removeEventListener("resize", ask);
    };
  }, [router]);

  return (
    <div className="home-hero" style={height ? { height } : undefined}>
      {src && <iframe ref={ref} className="home-frame" src={src} title="GoAbroadly home: your journey passport"
        onLoad={() => {
          setLoaded(true); syncRef.current();
          // the hero's buttons are in the frame (same origin): count their clicks as the page's own
          try { ref.current?.contentDocument?.addEventListener("click", e => trackClicks(e, "/"), true); } catch { /* not reachable */ }
        }} />}
      <Loader full done={loaded} />
    </div>
  );
}
