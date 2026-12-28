// Shared reference data for the site (safe to use in client and server components).
// Services, countries, study guides and blog posts live in the database now (lib/data/*, edited in the admin).
import { ICON } from "@ga/shared/icons";
import { catKey } from "@ga/shared/constants";

export { ICON, catKey };

// region keys used in the markup (data-tags) and their names
export const REGION = { europe: "Europe", americas: "North America", apac: "Asia-Pacific", mideast: "Middle East" };
export const VISAS = {
  Study: ["student-visa", "research-visa", "language-course-visa", "exchange-program-visa"],
  Work: ["skilled-worker-visa", "temporary-work-visa", "business-visa", "self-employment-visa"],
  Immigration: ["permanent-residency", "family-sponsorship", "investor-visa", "visitor-visa"],
};
export const VISA_ICON = { Study: "cap", Work: "building", Immigration: "home" };
// one icon per visa (the visa cards and panels on /visa-types)
export const VISA_ICONS = {
  "student-visa": "cap", "research-visa": "eye", "language-course-visa": "mic", "exchange-program-visa": "globe",
  "skilled-worker-visa": "shield", "temporary-work-visa": "clock", "business-visa": "building", "self-employment-visa": "star",
  "permanent-residency": "home", "family-sponsorship": "users", "investor-visa": "coins", "visitor-visa": "plane",
};
export const LEGAL = ["privacy-policy", "terms-and-conditions", "refund-policy", "cookie-policy", "terms"];
export const WHY_GA = [
  ["shield", "ICEF certified experts", "Counsellors with a strong record of international placements"],
  ["eye", "Transparent process", "Regular updates and clear communication at every step"],
  ["award", "98% visa success rate", "Consistent results across thousands of student visa applications"],
  ["gift", "Free consultation", "A free profile evaluation, with no hidden costs"],
  ["clock", "Dedicated support 24/7", "Help whenever you need it, around the clock"],
  ["globe", "Global presence", "Offices in multiple countries"],
];
// The rating is not here: it comes from Google (ratingStats() in lib/data/reviews.ts).
export const STATS = [["25000", "+", "Happy students"], ["35000", "+", "Visas processed"], ["98", "%", "Visa success rate"]];

// The Ahmedabad office: Monday to Saturday, 9:30 AM to 6:30 PM IST. Its local time now, and whether it's open.
export function officeNow(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(at).map(x => [x.type, x.value]));
  const h = +p.hour, m = +p.minute, mins = h * 60 + m;
  return { h, m, open: p.weekday !== "Sun" && mins >= 570 && mins < 1110, label: `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` };
}
