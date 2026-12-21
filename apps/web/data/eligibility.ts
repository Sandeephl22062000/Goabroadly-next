// The home page's eligibility checker (components/EligibilityChecker.tsx). The rules are the ones the checker on the
// live site (and templates/landing.html) uses; the three result names and gauge positions are new.
// TODO_CONFIRM the whole table with the owner. Everything runs in the browser: no answer is sent or stored.

export const QUALIFICATIONS = ["12th Pass", "Bachelor's", "Master's"] as const;
export const IELTS_BANDS = ["5.5", "6.0", "6.5", "7.0+"] as const;
export const OFFER = ["Yes", "No"] as const;

export type Answers = { qualification: (typeof QUALIFICATIONS)[number]; ielts: (typeof IELTS_BANDS)[number]; offer: (typeof OFFER)[number] };
export type Result = {
  /** "Strong profile", "Good profile" or "Needs a plan" */
  label: string;
  /** where the needle points: 0 = far left, 1 = far right */
  score: number;
  /** the live site's message for the same answers */
  text: string;
};

type Rule = { when: (a: Answers) => boolean; result: Result };

/** First match wins. TODO_CONFIRM: the owner may want the qualification to count too. */
export const RULES: Rule[] = [
  { when: a => a.offer === "Yes", result: { label: "Strong profile", score: .88, text: "You are highly eligible! Book a free consultation to proceed." } },
  { when: a => a.ielts === "6.5" || a.ielts === "7.0+", result: { label: "Good profile", score: .62, text: "You have a strong profile. Let's find you a university!" } },
  { when: () => true, result: { label: "Needs a plan", score: .3, text: "You are eligible, but we can help improve your chances. Contact us!" } },
];

export function checkEligibility(a: Answers): Result {
  return (RULES.find(r => r.when(a)) ?? RULES[RULES.length - 1]!).result;
}
