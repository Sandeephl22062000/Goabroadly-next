import { describe, expect, it } from "vitest";
import { clockFromSlot, consultationTimesSchema, DEFAULT_CONSULTATION_TIMES, readConsultationTimes, slotFromClock, slotMinutes } from "./settings";

describe("consultation time slots", () => {
  it("reads a slot as minutes after midnight", () => {
    expect(slotMinutes("12:00 AM")).toBe(0);
    expect(slotMinutes("09:30 AM")).toBe(570);
    expect(slotMinutes("12:15 PM")).toBe(735);
    expect(slotMinutes("05:00 PM")).toBe(1020);
    expect(slotMinutes("5 PM")).toBeNull();
  });
  it("converts to and from a time input's value", () => {
    expect(slotFromClock("00:05")).toBe("12:05 AM");
    expect(slotFromClock("09:30")).toBe("09:30 AM");
    expect(slotFromClock("12:00")).toBe("12:00 PM");
    expect(slotFromClock("17:45")).toBe("05:45 PM");
    expect(slotFromClock("25:00")).toBeNull();
    expect(clockFromSlot("05:45 PM")).toBe("17:45");
    expect(clockFromSlot("nonsense")).toBe("");
  });
  it("sorts the saved list, earliest first", () => {
    expect(consultationTimesSchema.parse(["02:00 PM", "09:00 AM", "12:30 PM"])).toEqual(["09:00 AM", "12:30 PM", "02:00 PM"]);
  });
  it.each([[[]], [["09:00 AM", "09:00 AM"]], [["9am"]]])("refuses %o", list => expect(consultationTimesSchema.safeParse(list).success).toBe(false));
  it("falls back to the defaults when nothing valid is stored", () => {
    expect(readConsultationTimes(undefined)).toEqual(DEFAULT_CONSULTATION_TIMES);
    expect(readConsultationTimes(["bad"])).toEqual(DEFAULT_CONSULTATION_TIMES);
    expect(readConsultationTimes(["03:00 PM"])).toEqual(["03:00 PM"]);
  });
});
