// Interaction events (button clicks, stamps, flips, form submits). The site's own analytics (components/Analytics.tsx,
// /api/track) only records page views, so these go to a tag manager or Google Analytics if one is added to the site
// (window.dataLayer / window.gtag) and are otherwise dropped: nothing is sent anywhere until one is configured.
// Every call also fires a "ga:event" DOM event, so a later integration (or a test) can listen without touching callers.
// Visitors who ask not to be tracked (Do Not Track, Global Privacy Control) are skipped, as for page views.

export type EventName =
  | "hero_cta_click" | "passport_stamp" | "journey_step_view" | "review_card_flip" | "eligibility_submit"
  | "free_assessment_submit" | "contact_submit" | "whatsapp_click" | "scene_mode";

export type EventProps = Record<string, string | number | boolean | undefined>;

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

const once = new Set<string>();

/** Records `name` with `props`. With `onceKey`, only the first call with that key in this page load counts. */
export function trackEvent(name: EventName, props: EventProps = {}, onceKey?: string): void {
  if (typeof window === "undefined") return;
  if (onceKey) { if (once.has(onceKey)) return; once.add(onceKey); }
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl === true) return;
    const w = window as W;
    if (typeof w.gtag === "function") w.gtag("event", name, props);
    else if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event: name, ...props });
    dispatchEvent(new CustomEvent("ga:event", { detail: { name, props } }));
  } catch {
    // never let analytics break the page
  }
}
