// Shared reference data for the site (safe to use in client and server components)

export const COUNTRIES = [
  // slug, name, airport code, landmark drawing index (-1 = none), ink colour, region
  ["uk", "United Kingdom", "LHR", 0, "#23469E", "europe"],
  ["germany", "Germany", "BER", 4, "#8A4B12", "europe"],
  ["france", "France", "CDG", 7, "#6B2D82", "europe"],
  ["ireland", "Ireland", "DUB", 5, "#1F6F43", "europe"],
  ["netherlands", "Netherlands", "AMS", 8, "#B4531A", "europe"],
  ["sweden", "Sweden", "ARN", -1, "#1F5FA8", "europe"],
  ["canada", "Canada", "YYZ", 1, "#B12F2B", "americas"],
  ["usa", "United States", "JFK", 3, "#2E6B4B", "americas"],
  ["australia", "Australia", "SYD", 2, "#0F6E78", "apac"],
  ["new-zealand", "New Zealand", "AKL", 6, "#27578F", "apac"],
  ["singapore", "Singapore", "SIN", 9, "#9E2560", "apac"],
  ["dubai", "Dubai", "DXB", -1, "#A0611B", "mideast"],
].map(([slug, name, code, lm, ink, region]) => ({ slug, name, code, lm, ink, region }));
export const COUNTRY = Object.fromEntries(COUNTRIES.map(c => [c.slug, c]));
export const REGION = { europe: "Europe", americas: "North America", apac: "Asia-Pacific", mideast: "Middle East" };
export const GUIDES = ["uk", "canada", "australia", "usa", "germany", "ireland", "new-zealand", "france", "netherlands", "singapore"];
export const SERVICES = ["visa-consultation", "university-admission", "sop-writing", "education-loan-assistance", "scholarship-guidance", "application-assistance",
  "interview-preparation", "visa-filing", "document-verification", "accommodation-support", "travel-assistance", "post-landing-services"];
export const VISAS = {
  Study: ["student-visa", "research-visa", "language-course-visa", "exchange-program-visa"],
  Work: ["skilled-worker-visa", "temporary-work-visa", "business-visa", "self-employment-visa"],
  Immigration: ["permanent-residency", "family-sponsorship", "investor-visa", "visitor-visa"],
};
export const POSTS = ["budgeting-finances-studying-abroad", "navigating-student-visa-process", "top-5-tips-adapting-education-system"];
export const POST_META = {
  "budgeting-finances-studying-abroad": { color: "#0F7C86", icon: "coins", excerpt: "Manage your money wisely: the best ways to budget and save while enjoying your time abroad." },
  "navigating-student-visa-process": { color: "#2F5BE0", icon: "passport", excerpt: "The visa process doesn't have to be a nightmare. A step-by-step guide to securing your student visa." },
  "top-5-tips-adapting-education-system": { color: "#5B3BD6", icon: "cap", excerpt: "Moving to a foreign university can be challenging. Five actionable tips to help you adapt quickly." },
};
export const LEGAL = ["privacy-policy", "terms-and-conditions", "refund-policy", "cookie-policy", "terms"];
export const SVC_ICON = Object.fromEntries(SERVICES.map((s, i) => [s, ["passport", "building", "pen", "coins", "award", "file", "mic", "stamp", "check", "home", "plane", "pin"][i]]));
export const VISA_ICON = { Study: "cap", Work: "building", Immigration: "home" };
export const WHY_GA = [
  ["shield", "ICEF certified experts", "Counsellors with a strong record of international placements"],
  ["eye", "Transparent process", "Regular updates and clear communication at every step"],
  ["award", "98% visa success rate", "Consistent results across thousands of student visa applications"],
  ["gift", "Free consultation", "A free profile evaluation, with no hidden costs"],
  ["clock", "Dedicated support 24/7", "Help whenever you need it, around the clock"],
  ["globe", "Global presence", "Offices in multiple countries"],
];
export const STATS = [["25000", "+", "Happy students"], ["35000", "+", "Visas processed"], ["98", "%", "Visa success rate"], ["4.9", "/5", "Average rating"]];
export const ICON = {
  "passport": "<rect x=\"5\" y=\"2.5\" width=\"14\" height=\"19\" rx=\"2\"/><circle cx=\"12\" cy=\"10\" r=\"3.2\"/><path d=\"M8.8 10h6.4M12 6.8c1 1 1 5.4 0 6.4M12 6.8c-1 1-1 5.4 0 6.4M9 16.5h6\"/>",
  "building": "<path d=\"M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7M12 3 3 8h18z\"/>",
  "pen": "<path d=\"M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z\"/>",
  "coins": "<circle cx=\"9\" cy=\"9\" r=\"6\"/><path d=\"M14.5 4.6A6 6 0 1 1 10 20M9 6v6M7 8h3a1 1 0 0 1 0 2H8a1 1 0 0 0 0 2h3\"/>",
  "award": "<circle cx=\"12\" cy=\"9\" r=\"6\"/><path d=\"m8.5 13.5-1.5 8 5-3 5 3-1.5-8\"/>",
  "file": "<path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z\"/><path d=\"M14 3v6h6M8 13h8M8 17h5\"/>",
  "mic": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/><path d=\"M8 9h8M8 13h5\"/>",
  "stamp": "<path d=\"M9 3h6l-1 7h3a2 2 0 0 1 2 2v3H5v-3a2 2 0 0 1 2-2h3zM4 19h16\"/>",
  "check": "<path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z\"/><path d=\"M14 3v6h6M8.5 15l2.5 2.5 5-5\"/>",
  "home": "<path d=\"M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6\"/>",
  "plane": "<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z\"/>",
  "pin": "<path d=\"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/>",
  "cap": "<path d=\"M2 9 12 4l10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6\"/>",
  "shield": "<path d=\"M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z\"/><path d=\"m8.5 12 2.5 2.5 5-5\"/>",
  "eye": "<path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "gift": "<rect x=\"3\" y=\"8\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M12 8v13M3 12h18M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>",
  "globe": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z\"/>",
  "phone": "<path d=\"M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z\"/>",
  "mail": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 7 9 6 9-6\"/>",
  "users": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.2 2.6 3.6 5.5\"/>",
  "star": "<path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z\"/>"
};
