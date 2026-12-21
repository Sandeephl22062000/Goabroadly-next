// Content for the home page's React sections (app/page.tsx) that is not in the database yet.
// Anything marked TODO_CONFIRM must be confirmed (or replaced) by the owner before launch; the site renders those
// values as they are, so a placeholder is visible until it is filled in.

/** The marker the site shows wherever the owner still has to supply a value. */
export const TODO = "TODO_CONFIRM";
export const isTodo = (v: string) => v.includes("TODO_");

/** The ten study-abroad destinations of the passport hero, in its order: flag, the visa chips it shows and the city
 *  its routes fly to (copied from templates/landing.html, DEST and VISAS). */
export const PASSPORT: Record<string, { flag: string; visas: string[]; city: string; lat: number; lon: number }> = {
  uk: { flag: "🇬🇧", visas: ["Study", "Work", "Visit", "Settle"], city: "London", lat: 51.5, lon: -0.12 },
  canada: { flag: "🇨🇦", visas: ["Study", "Work", "PR", "Visit"], city: "Toronto", lat: 43.65, lon: -79.38 },
  australia: { flag: "🇦🇺", visas: ["Study", "Work", "Visit", "PR"], city: "Sydney", lat: -33.87, lon: 151.21 },
  usa: { flag: "🇺🇸", visas: ["Study", "Work", "Visit", "Settle"], city: "New York", lat: 40.71, lon: -74.0 },
  germany: { flag: "🇩🇪", visas: ["Study", "Work", "EU Blue Card"], city: "Berlin", lat: 52.52, lon: 13.4 },
  ireland: { flag: "🇮🇪", visas: ["Study", "Work", "Visit", "PR"], city: "Dublin", lat: 53.35, lon: -6.26 },
  "new-zealand": { flag: "🇳🇿", visas: ["Study", "Work", "Visit", "PR"], city: "Auckland", lat: -36.85, lon: 174.76 },
  france: { flag: "🇫🇷", visas: ["Study", "Work", "Visit"], city: "Paris", lat: 48.86, lon: 2.35 },
  netherlands: { flag: "🇳🇱", visas: ["Study", "Work", "Visit"], city: "Amsterdam", lat: 52.37, lon: 4.9 },
  singapore: { flag: "🇸🇬", visas: ["Study", "Work", "Visit"], city: "Singapore", lat: 1.35, lon: 103.82 },
};

/** Post-study work visa length per country, for the /countries compare table. TODO_CONFIRM every value with the owner. */
export const WORK_VISA: Record<string, string> = {
  uk: TODO, germany: TODO, france: TODO, ireland: TODO, netherlands: TODO, sweden: TODO,
  canada: TODO, usa: TODO, australia: TODO, "new-zealand": TODO, singapore: TODO, dubai: TODO,
};

/** The Proof section's four slabs. The first three and the rating also appear in the hero; 200+ partner universities
 *  is new. TODO_CONFIRM current values. */
export const PROOF_STATS: { value: number; suffix: string; label: string; note?: string; decimals?: number }[] = [
  { value: 25000, suffix: "+", label: "Students guided" },
  { value: 4.9, suffix: "", label: "Google rating", note: "from 2,000+ reviews", decimals: 1 },
  { value: 98, suffix: "%", label: "Visa success rate" },
  { value: 200, suffix: "+", label: "Partner universities" },
];
export const PROOF_STATS_TODO = true; // TODO_CONFIRM: set to false once the owner confirms the four values above

/** The Google rating badge. TODO_CONFIRM the numbers; TODO_GOOGLE_URL: the business profile link. */
export const GOOGLE = { rating: "4.9", reviews: "2,000+", url: "TODO_GOOGLE_URL" };

/** Partner university logos: placeholders until real, permitted logos are supplied (TODO_LOGO). */
export const PARTNER_LOGOS: { name: string; src?: string }[] = Array.from({ length: 6 }, (_, i) => ({ name: `TODO_LOGO ${i + 1}` }));

/** The journey section's four steps. The titles are fixed; the copy is TODO_CONFIRM with the owner. */
export const JOURNEY_STEPS: { title: string; text: string }[] = [
  { title: "Free counselling", text: "TODO_CONFIRM: a counsellor in Ahmedabad looks at your profile, goals and budget, and maps out the countries and courses that fit." },
  { title: "University applications", text: "TODO_CONFIRM: we shortlist universities with you, then prepare and file every application, SOP and reference." },
  { title: "Visa filing", text: "TODO_CONFIRM: your visa file is checked line by line before it goes in, and you are coached for the interview." },
  { title: "Departure and support", text: "TODO_CONFIRM: pre-departure briefing, accommodation and pickup, and help after you land." },
];
export const JOURNEY_FINAL = "Free flight ticket for every student we place";
