"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// The scroll button beside the WhatsApp button (root layout, so it stays put between pages): in the top half of a page
// its arrow points down and it takes you to the bottom; past the middle it turns round and takes you back to the top.
// A ring around it fills as the page scrolls. On the home page the page that scrolls is the one inside the site's frame
// (components/HomeFrame.jsx, same origin), so it follows and scrolls that one. Hidden on pages too short to scroll.
// Styles: app/globals.css ".sb".
export default function ScrollButton() {
  const path = usePathname();
  const ref = useRef<HTMLButtonElement>(null);
  const [up, setUp] = useState(false);
  const [show, setShow] = useState(false);
  const win = useRef<Window | null>(null);

  useEffect(() => {
    let raf = 0, bound: Window | null = null;
    // the window that scrolls: the home page's frame while it is shown, otherwise this one
    const target = (): Window => {
      const f = document.querySelector<HTMLIFrameElement>("iframe.home-frame");
      try { if (f?.contentWindow?.document.documentElement) return f.contentWindow; } catch { /* not ready */ }
      return window;
    };
    const measure = () => {
      raf = 0;
      const w = win.current; if (!w) return;
      let y = 0, max = 0;
      try { y = w.scrollY; max = w.document.documentElement.scrollHeight - w.innerHeight; } catch { return; }
      const k = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      ref.current?.style.setProperty("--p", k.toFixed(4));
      setShow(max > w.innerHeight * .5);
      setUp(k > .5);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    const unbind = () => { if (!bound) return; try { bound.removeEventListener("scroll", onScroll); bound.removeEventListener("resize", onScroll); } catch { /* gone */ } bound = null; };
    const bind = () => {
      unbind();
      const w = target(); win.current = w; bound = w;
      w.addEventListener("scroll", onScroll, { passive: true }); w.addEventListener("resize", onScroll);
      onScroll();
    };
    bind();
    // the home page's frame loads after this runs, and its page grows as it loads: bind again then, and measure later
    const onLoad = (e: Event) => { if (e.target instanceof HTMLIFrameElement) bind(); };
    document.addEventListener("load", onLoad, true);
    const later = [setTimeout(bind, 1200), setTimeout(onScroll, 4000)];
    const sizes = new ResizeObserver(onScroll); sizes.observe(document.body);
    return () => { unbind(); cancelAnimationFrame(raf); document.removeEventListener("load", onLoad, true); later.forEach(clearTimeout); sizes.disconnect(); };
  }, [path]);

  const go = () => {
    const w = win.current; if (!w) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = up ? 0 : w.document.documentElement.scrollHeight;
    w.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <button ref={ref} type="button" className={`sb${up ? " up" : ""}`} hidden={!show} onClick={go}
      aria-label={up ? "Back to the top of the page" : "Scroll to the bottom of the page"}>
      <svg className="sb-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" pathLength="1" /></svg>
      <svg className="sb-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
    </button>
  );
}
