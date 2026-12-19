import { describe, expect, it } from "vitest";
import { z } from "zod";
import { diffOf, fieldErrorsOf } from "@/lib/action-helpers";
import { csvCell } from "@/lib/csv";
import { filterQs, requestQuery, requestWhere } from "@/lib/requests";
import { changePasswordSchema, passwordSchema } from "@/lib/passwords";

describe("diffOf", () => {
  it("records only what changed, never password hashes or timestamps", () => {
    const before = { name: "A", intro: "x", list: [1, 2], passwordHash: "h1", updatedAt: new Date(1) };
    const after = { name: "A", intro: "y", list: [1, 2, 3], passwordHash: "h2", updatedAt: new Date(2) };
    expect(diffOf(before, after)).toEqual({ intro: ["x", "y"], list: [[1, 2], [1, 2, 3]] });
  });
});

describe("fieldErrorsOf", () => {
  it("keys the first message by the field's path", () => {
    const r = z.object({ name: z.string().min(2, "Too short"), items: z.array(z.object({ title: z.string().min(1, "Required") })) })
      .safeParse({ name: "A", items: [{ title: "ok" }, { title: "" }] });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrorsOf(r.error)).toEqual({ name: "Too short", "items.1.title": "Required" });
  });
});

describe("passwords", () => {
  it.each(["short1!", "onlylettersandmore", "123456789012345"])("refuses %s", p => expect(passwordSchema.safeParse(p).success).toBe(false));
  it("accepts a long mixed password", () => expect(passwordSchema.safeParse("correct-horse-42").success).toBe(true));
  it("wants the new password twice and different from the old one", () => {
    expect(changePasswordSchema.safeParse({ current: "old-pass-12345", next: "new-pass-12345", confirm: "new-pass-1234X" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ current: "same-pass-12345", next: "same-pass-12345", confirm: "same-pass-12345" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ current: "old-pass-12345", next: "new-pass-12345", confirm: "new-pass-12345" }).success).toBe(true);
  });
});

describe("request filters", () => {
  it("default to everything not archived, page 1, and ignore nonsense", () => {
    const q = requestQuery.parse({ status: "whatever", page: "-3", from: "yesterday", to: "2026-13-45" });
    expect(q).toEqual({ status: "open", q: undefined, from: undefined, to: undefined, page: 1 });
    expect(requestWhere("enquiries", q)).toEqual({ type: "CONTACT", status: { not: "ARCHIVED" } });
    expect(requestWhere("bookings", q)).toEqual({ type: "CONSULTATION", status: { not: "ARCHIVED" } });
    expect(filterQs(q)).toBe("");
  });
  it("search name, email and phone", () => {
    const w = requestWhere("enquiries", requestQuery.parse({ status: "NEW", q: "asha" }));
    expect(w).toMatchObject({ type: "CONTACT", status: "NEW" });
    expect(w.OR).toHaveLength(3);
    // a report's reference also finds the request
    expect(requestWhere("enquiries", requestQuery.parse({ q: "NCU3LXX3" })).OR).toContainEqual({ id: { endsWith: "ncu3lxx3" } });
  });
  it("take whole days in India time, both included, in either order", () => {
    const f = requestQuery.parse({ from: "2026-12-19", to: "2026-12-01", status: "all" });
    expect(f).toMatchObject({ from: "2026-12-01", to: "2026-12-19" });
    expect(requestWhere("bookings", f)).toEqual({
      type: "CONSULTATION",
      createdAt: { gte: new Date("2026-11-30T18:30:00.000Z"), lt: new Date("2026-12-19T18:30:00.000Z") },
    });
    expect(filterQs(f)).toBe("status=all&from=2026-12-01&to=2026-12-19");
  });
});

describe("csvCell", () => {
  it("quotes and escapes", () => {
    expect(csvCell('He said "hi", then left')).toBe('"He said ""hi"", then left"');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
    expect(csvCell(null)).toBe("");
  });
  it.each(["=HYPERLINK(\"http://x\")", "+1 234", "-cmd", "@SUM(A1)"])("keeps %s from running as a formula", v => {
    expect(csvCell(v).replace(/^"/, "").startsWith("'")).toBe(true);
  });
});
