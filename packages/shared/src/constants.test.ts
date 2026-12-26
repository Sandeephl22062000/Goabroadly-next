import { describe, expect, it } from "vitest";
import { catKey, dateToDay, dayToDate, formatPostDate, isCacheTag, parsePostDate, readingMinutes, slugify } from "./constants";

describe("slugify", () => {
  it.each([
    ["Study in the UK!", "study-in-the-uk"],
    ["SOP & LOR Writing", "sop-and-lor-writing"],
    ["  Crème brûlée  ", "creme-brulee"],
    ["1. Before you apply", "1-before-you-apply"],
    ["---", ""],
  ])("%s → %s", (input, out) => expect(slugify(input)).toBe(out));
  it("keeps slugs to 80 characters without a trailing hyphen", () => {
    const s = slugify("word ".repeat(40));
    expect(s.length).toBeLessThanOrEqual(80);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("post dates", () => {
  it("shows a stored day the way the blog always has, whatever the server's time zone", () => {
    expect(formatPostDate(parsePostDate("Nov 12, 2026"))).toBe("Nov 12, 2026");
    expect(formatPostDate(parsePostDate("Oct 9, 2026"))).toBe("Oct 9, 2026");
    expect(parsePostDate("Dec 3, 2026").toISOString()).toBe("2026-12-03T00:00:00.000Z");
  });
  it("round-trips YYYY-MM-DD", () => {
    expect(dateToDay(dayToDate("2026-02-28"))).toBe("2026-02-28");
  });
  it("refuses a label that isn't a date", () => expect(() => parsePostDate("someday")).toThrow());
});

describe("readingMinutes", () => {
  it("is words ÷ 200, rounded up, at least one", () => {
    expect(readingMinutes([])).toBe(1);
    expect(readingMinutes(["one two three"])).toBe(1);
    expect(readingMinutes(["  " + "word ".repeat(200)])).toBe(1);
    expect(readingMinutes(["word ".repeat(201)])).toBe(2);
    expect(readingMinutes(["word ".repeat(429)])).toBe(3);
    expect(readingMinutes(Array.from({ length: 10 }, () => "word ".repeat(100).trim()))).toBe(5);
  });
});

describe("small helpers", () => {
  it("makes the blog's filter keys", () => expect(catKey("Visa Guide")).toBe("visa-guide"));
  it("knows the cache tags", () => {
    expect(isCacheTag("blog")).toBe(true);
    expect(isCacheTag("everything")).toBe(false);
    expect(isCacheTag(42)).toBe(false);
  });
});
