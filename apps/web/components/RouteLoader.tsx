"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Loader from "./Loader";

// The loader between pages. A click on a link to another page of the site (or a move the home page's frame asks for,
// "ga:navigating") puts the class "ga-nav" on <html>; CSS then shows the overlay if the new page takes longer than a
// moment (app/loader.css), and the class comes off as soon as the address changes. It is a class rather than React
// state because React holds back updates while Next.js is changing pages, so state set at the click wouldn't show.
// Done here rather than with app/loading.tsx, which would make Next.js answer 200 instead of 404 for a blog post or
// country that doesn't exist (the page starts streaming before it is known to be missing).

const GIVE_UP_MS = 12_000;
let giveUp: ReturnType<typeof setTimeout> | undefined;

function start() {
  document.documentElement.classList.add("ga-nav");
  clearTimeout(giveUp);
  giveUp = setTimeout(stop, GIVE_UP_MS);
}
function stop() {
  document.documentElement.classList.remove("ga-nav");
  clearTimeout(giveUp);
}

export default function RouteLoader() {
  const path = usePathname();

  // the new page is here
  useEffect(() => { stop(); }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // (Next.js links stop the browser's own navigation, so defaultPrevented can't be used to tell)
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      let url: URL;
      try { url = new URL(a.href, location.href); } catch { return; }
      // other sites, mail and phone links, and links within the same page don't load a page here
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      start();
    };
    // the browser's back and forward buttons change the address themselves
    document.addEventListener("click", onClick);
    addEventListener("ga:navigating", start);
    return () => { document.removeEventListener("click", onClick); removeEventListener("ga:navigating", start); stop(); };
  }, []);

  return <Loader overlay />;
}
