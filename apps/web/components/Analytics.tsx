"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/client/track";

// Reports each page view to /api/track (the site's own server; no third party, no cookies). Visitors whose browser
// asks not to be tracked (Do Not Track, Global Privacy Control) are not counted. The home page's frame
// (/landing.html) doesn't load this, so the home page counts once, as "/".

let loadedReported = false;
let last = { path: "", at: 0 };

function report(path: string) {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl === true) return;
  // React's development double-run, or the same page reported twice in a row
  if (last.path === path && Date.now() - last.at < 2000) return;
  last = { path, at: Date.now() };
  const entry = !loadedReported;
  loadedReported = true;
  const body = JSON.stringify({
    path, entry,
    // the referrer and campaign only mean something on the first page of a visit
    referrer: entry ? document.referrer : "",
    utm: entry ? new URLSearchParams(location.search).get("utm_source") : null,
    touch: nav.maxTouchPoints || 0,
  });
  try {
    if (!nav.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch {
    // never let analytics break the page
  }
}

/** Clicks worth counting anywhere on the site (lib/client/track.ts): the hero's call-to-action buttons and WhatsApp
 *  links. One listener on the document; HomeFrame adds the same one to the home page's hero frame. */
export function trackClicks(e: Event, where = location.pathname) {
  // the frame's elements come from another window, so no instanceof checks here
  const t = e.target as Element | null;
  const el = typeof t?.closest === "function" ? t.closest("a, button") : null;
  if (!el) return;
  const label = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (el.tagName === "A" && /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test((el as HTMLAnchorElement).href)) trackEvent("whatsapp_click", { path: where });
  else if (el.closest(".ph .ctas, .pp-actions") || el.id === "tourBook") trackEvent("hero_cta_click", { path: where, label });
}

export default function Analytics() {
  const path = usePathname();
  useEffect(() => { if (path) report(path); }, [path]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => trackClicks(e);
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
