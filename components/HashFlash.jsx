"use client";
import { useEffect } from "react";

// Briefly rings the card a #hash link lands on (e.g. /countries#uk from the navbar), so it's clear which one you picked.
// Done in script because Next's client-side navigation doesn't reliably update the CSS :target state.
export default function HashFlash({ selector }) {
  useEffect(() => {
    const flash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id && document.getElementById(id);
      if (!el || !el.matches(selector)) return;
      el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");   // restart the ring if it's the same card again
      dispatchEvent(new Event("scroll"));          // let the chip rail (SiteEffects) re-mark: a card in the same row needs no scroll
    };
    const first = setTimeout(flash, 300);
    let poll = 0;
    // a link on this page: Next updates the URL a moment after the click, so wait for the hash to change (up to a second)
    const onClick = e => {
      const a = e.target.closest?.("a[href*='#']"); if (!a) return;
      const want = new URL(a.href, location.href);
      if (want.pathname !== location.pathname) return;                       // another page: the first-load flash covers it
      clearInterval(poll); let n = 0;
      poll = setInterval(() => { if (location.hash === want.hash || ++n > 20) { clearInterval(poll); flash(); } }, 50);
    };
    document.addEventListener("click", onClick);
    addEventListener("hashchange", flash); addEventListener("popstate", flash);
    return () => { clearTimeout(first); clearInterval(poll); document.removeEventListener("click", onClick); removeEventListener("hashchange", flash); removeEventListener("popstate", flash); };
  }, [selector]);
  return null;
}
