"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Loader from "./Loader";
import { BOOT_MAX_MS } from "@/lib/boot";

// The site's one page loader (the globe and paper plane of components/Loader.tsx), shown the same way every time:
//  - when a page is opened or reloaded: BOOT_SCRIPT (lib/boot.ts, in <head>, before the first paint) puts "ga-boot" on <html>, so
//    the loader covers the page from the very first frame; it goes once the page has loaded and its 3D hero (a
//    SceneShell or the countries world) is ready, so the visitor never sees a stand-in swap for the real scene. The
//    home page has its own full-screen loader (components/HomeFrame.jsx) and is left alone.
//  - between pages, as below.
// The loader between pages. A click on a link to another page of the site (or a move the home page's frame asks for,
// "ga:navigating") puts the class "ga-nav" on <html>; CSS then shows the overlay if the new page takes longer than a
// moment (app/loader.css), and the class comes off as soon as the address changes. It is a class rather than React
// state because React holds back updates while Next.js is changing pages, so state set at the click wouldn't show.
// Done here rather than with app/loading.tsx, which would make Next.js answer 200 instead of 404 for a blog post or
// country that doesn't exist (the page starts streaming before it is known to be missing).

const GIVE_UP_MS = 12_000;
/** After a page change, the longest the loader waits for the new page's 3D hero. */
const HERO_WAIT_MS = 4_000;

// the 3D hero on screen is ready: each SceneShell near the top says so in data-scene (ready, failed, or off where
// no scene runs on this device), and the countries world by its "ready" class or its flat stand-in
function heroReady() {
  const shells = [...document.querySelectorAll("main .shell")].filter(el => el.getBoundingClientRect().top < innerHeight);
  const world = document.querySelector("main .wh");
  if (world && !world.classList.contains("ready") && !world.querySelector(".wh-fb")) return false;
  return shells.every(el => ["ready", "failed", "off"].includes(el.getAttribute("data-scene") || ""));
}
// the page is ready to be seen: loaded, and its 3D hero ready (or failed, or not running here); then the loader fades
function bootDone() {
  const d = document.documentElement;
  if (!d.classList.contains("ga-boot")) return () => {};
  let over = false, timer: ReturnType<typeof setTimeout> | undefined;
  const finish = () => {
    if (over) return; over = true;
    d.classList.add("ga-boot-out");
    timer = setTimeout(() => d.classList.remove("ga-boot", "ga-boot-out"), 380);
  };
  let poll: ReturnType<typeof setInterval> | undefined;
  const loaded = () => { poll = setInterval(() => { if (heroReady()) { clearInterval(poll); finish(); } }, 100); };
  if (document.readyState === "complete") loaded(); else addEventListener("load", loaded, { once: true });
  const cap = setTimeout(finish, BOOT_MAX_MS - 500);
  return () => { clearInterval(poll); clearTimeout(cap); clearTimeout(timer); removeEventListener("load", loaded); };
}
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

  // the new page is here; if the loader is up, it stays until the page's 3D hero is ready (at most HERO_WAIT_MS)
  useEffect(() => {
    if (!document.documentElement.classList.contains("ga-nav")) return;
    const t0 = performance.now();
    const poll = setInterval(() => { if (heroReady() || performance.now() - t0 > HERO_WAIT_MS) { clearInterval(poll); stop(); } }, 80);
    return () => clearInterval(poll);
  }, [path]);
  // a page opened directly: the loader from the first paint until it is ready
  useEffect(() => bootDone(), []);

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
