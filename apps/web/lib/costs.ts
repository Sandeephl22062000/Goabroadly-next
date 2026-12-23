// The cost breakdown card on the country and study guide pages (components/guide/GuideExtras.tsx). It invents nothing:
// each category takes the first line of the guide's own "Tuition fees and living costs" list that names it, and shows
// a bar only when that line contains a figure (a sum of money or a range). Categories with no figure on the page show
// TODO_CONFIRM. Bars compare the top of each range per year (a monthly figure × 12, a semester's × 2), so the label
// keeps the page's own wording ("€800–€1,100 per month") while the bar lengths stay comparable.

export const COST_KINDS = [
  { key: "tuition", label: "Tuition", match: /tuition/i },
  { key: "living", label: "Living costs", match: /living/i },
  { key: "visa", label: "Visa", match: /\bvisa\b|sevis|surcharge|\bihs\b/i },
  { key: "insurance", label: "Insurance", match: /insurance|\boshc\b/i },
] as const;

export type CostKind = (typeof COST_KINDS)[number]["key"];
export type CostItem = {
  key: CostKind; label: string;
  /** the figure as the page writes it, with its period ("£13,000–£22,000 per year"); null when the page gives none */
  figure: string | null;
  /** the top of the range per year, in the figure's own currency; null without a figure */
  yearly: number | null;
  /** 0–1: this bar against the longest one */
  share: number;
};

const CUR = String.raw`(?:£|€|\$|USD|CAD|AUD|NZD|SGD|AED|INR|₹)`;
const NUM = String.raw`\d[\d,]*(?:\.\d+)?`;
const MONEY = new RegExp(`(${CUR})\\s?(${NUM})(?:\\s?(?:–|-|to)\\s?(?:${CUR})?\\s?(${NUM}))?`, "i");

const period = (line: string): { words: string; perYear: number } | null => {
  if (/per\s+month|a\s+month|monthly/i.test(line)) return { words: "per month", perYear: 12 };
  if (/per\s+semester|semester/i.test(line)) return { words: "per semester", perYear: 2 };
  if (/per\s+year|a\s+year|annual|yearly|per\s+annum/i.test(line)) return { words: "per year", perYear: 1 };
  return null;
};
const num = (s: string) => Number(s.replace(/,/g, ""));

/** The four categories for a guide's fee lines. */
export function costBreakdown(lines: readonly string[]): CostItem[] {
  const items: CostItem[] = COST_KINDS.map(k => {
    const line = lines.find(l => k.match.test(l) && MONEY.test(l)) ?? null;
    const m = line?.match(MONEY);
    if (!line || !m) return { key: k.key, label: k.label, figure: null, yearly: null, share: 0 };
    const p = period(line), top = num(m[3] ?? m[2] ?? "0");
    return { key: k.key, label: k.label, figure: `${m[0].trim()}${p ? " " + p.words : ""}`, yearly: top * (p?.perYear ?? 1), share: 0 };
  });
  const max = Math.max(0, ...items.map(i => i.yearly ?? 0));
  return items.map(i => ({ ...i, share: i.yearly && max ? i.yearly / max : 0 }));
}
