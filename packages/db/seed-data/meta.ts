// The site's ordering and presentation data for the seeded collections, copied unchanged from the static site
// (apps/web/lib/site.js and apps/web/app/services/page.jsx at the pre-monorepo commit). The page text itself is in
// the JSON files next to this one. After seeding, the admin panel is the place to change any of it.
import type { IconName, RegionKey, ServiceStageKey } from "@ga/shared";

// slug, name, airport code, landmark drawing index (-1 = none), ink colour, region (the site's order)
export const COUNTRIES: readonly [string, string, string, number, string, RegionKey][] = [
  ["uk", "United Kingdom", "LHR", 0, "#23469E", "EUROPE"],
  ["germany", "Germany", "BER", 4, "#8A4B12", "EUROPE"],
  ["france", "France", "CDG", 7, "#6B2D82", "EUROPE"],
  ["ireland", "Ireland", "DUB", 5, "#1F6F43", "EUROPE"],
  ["netherlands", "Netherlands", "AMS", 8, "#B4531A", "EUROPE"],
  ["sweden", "Sweden", "ARN", -1, "#1F5FA8", "EUROPE"],
  ["canada", "Canada", "YYZ", 1, "#B12F2B", "AMERICAS"],
  ["usa", "United States", "JFK", 3, "#2E6B4B", "AMERICAS"],
  ["australia", "Australia", "SYD", 2, "#0F6E78", "APAC"],
  ["new-zealand", "New Zealand", "AKL", 6, "#27578F", "APAC"],
  ["singapore", "Singapore", "SIN", 9, "#9E2560", "APAC"],
  ["dubai", "Dubai", "DXB", -1, "#A0611B", "MIDEAST"],
];
export const CITY: Record<string, string> = {
  uk: "London", germany: "Berlin", france: "Paris", ireland: "Dublin", netherlands: "Amsterdam", sweden: "Stockholm", canada: "Toronto",
  usa: "New York", australia: "Sydney", "new-zealand": "Auckland", singapore: "Singapore", dubai: "Dubai",
};
// the short names /countries used (everything else used the full name)
export const SHORT: Record<string, string> = { uk: "UK", usa: "USA" };
// the study guides, in /study-abroad order
export const GUIDES = ["uk", "canada", "australia", "usa", "germany", "ireland", "new-zealand", "france", "netherlands", "singapore"];

// the services in their site order (header menu, footer, tints), with their icons
export const SERVICES = ["visa-consultation", "university-admission", "sop-writing", "education-loan-assistance", "scholarship-guidance", "application-assistance",
  "interview-preparation", "visa-filing", "document-verification", "accommodation-support", "travel-assistance", "post-landing-services"];
export const SVC_ICON: IconName[] = ["passport", "building", "pen", "coins", "award", "file", "mic", "stamp", "check", "home", "plane", "pin"];
export const TINTS = ["#2F6BFF", "#7C5CFF", "#FF8A3D", "#12B5A6", "#E5A100", "#2F8BFF", "#E0457B", "#3A5BFF", "#1FAF6B", "#F0642D", "#2FA7E0", "#9B5CF6"];
// where each service sits on the journey, in /services order within its stage
export const SERVICE_STAGE_OF: [ServiceStageKey, string[]][] = [
  ["PLAN", ["visa-consultation", "university-admission", "scholarship-guidance", "education-loan-assistance"]],
  ["APPLY", ["sop-writing", "application-assistance", "document-verification"]],
  ["VISA", ["interview-preparation", "visa-filing"]],
  ["LAND", ["travel-assistance", "accommodation-support", "post-landing-services"]],
];

// newest first
export const POSTS = ["pre-departure-checklist", "finding-student-accommodation", "choosing-the-right-study-destination", "choosing-your-english-test",
  "how-to-write-a-strong-sop", "finding-scholarships", "education-loans-explained", "visa-interview-questions", "part-time-jobs-while-studying",
  "navigating-student-visa-process", "budgeting-finances-studying-abroad", "top-5-tips-adapting-education-system"];
export const POST_META: Record<string, { color: string; icon: IconName }> = {
  "pre-departure-checklist": { color: "#B02E6B", icon: "plane" },
  "finding-student-accommodation": { color: "#A0611B", icon: "home" },
  "choosing-the-right-study-destination": { color: "#157A4C", icon: "globe" },
  "choosing-your-english-test": { color: "#0E7490", icon: "mic" },
  "how-to-write-a-strong-sop": { color: "#B4530F", icon: "pen" },
  "finding-scholarships": { color: "#7A4CC2", icon: "award" },
  "education-loans-explained": { color: "#B12F2B", icon: "shield" },
  "visa-interview-questions": { color: "#23469E", icon: "users" },
  "part-time-jobs-while-studying": { color: "#2E6B4B", icon: "clock" },
  "navigating-student-visa-process": { color: "#2F5BE0", icon: "passport" },
  "budgeting-finances-studying-abroad": { color: "#0F7C86", icon: "coins" },
  "top-5-tips-adapting-education-system": { color: "#5B3BD6", icon: "cap" },
};
export const POST_CATS = ["Visa Guide", "Applications", "Planning", "Funding", "Study Tips", "Careers"];
export const POST_STAGES: [string, string][] = [["Plan", "Pick a country and set a budget"], ["Apply", "Make your application stand out"], ["Visa", "Get your student visa"],
  ["Fly", "Get ready to leave"], ["Settle", "Find your feet on campus"]];
