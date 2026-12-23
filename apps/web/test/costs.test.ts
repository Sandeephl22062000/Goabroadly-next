import { describe, expect, it } from "vitest";
import { costBreakdown, type CostItem, type CostKind } from "@/lib/costs";

const by = (lines: string[]) => Object.fromEntries(costBreakdown(lines).map(i => [i.key, i])) as Record<CostKind, CostItem>;

describe("costBreakdown", () => {
  it("takes figures only from the page's own lines, keeping their wording", () => {
    const c = by([
      "Postgraduate tuition for international students: £13,000–£22,000 per year",
      "London has the highest living costs; Coventry is considerably more affordable",
    ]);
    expect(c.tuition.figure).toBe("£13,000–£22,000 per year");
    expect(c.tuition.yearly).toBe(22000);
    expect(c.tuition.share).toBe(1);
    // a living-cost line without a figure gives no bar
    expect(c.living.figure).toBeNull();
    expect(c.visa.figure).toBeNull();
    expect(c.insurance.share).toBe(0);
  });

  it("compares monthly and yearly figures per year", () => {
    const c = by(["Annual tuition typically AUD 20,000–45,000", "Living costs average €800–€1,100 per month, depending on the city"]);
    expect(c.tuition.figure).toBe("AUD 20,000–45,000 per year");
    expect(c.living.figure).toBe("€800–€1,100 per month");
    expect(c.living.yearly).toBe(13200);
    expect(c.living.share).toBeCloseTo(13200 / 45000);
  });

  it("ignores lines that name a category without a figure", () => {
    const c = by(["Most public universities charge little to no tuition for international students"]);
    expect(c.tuition.figure).toBeNull();
  });
});
