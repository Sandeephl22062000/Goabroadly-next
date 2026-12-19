import { describe, expect, it } from "vitest";
import { contactDetailsSchema, DEFAULT_CONTACT, readContactDetails, telHref } from "./contact";

describe("contact details", () => {
  it("the default passes its own check", () => expect(contactDetailsSchema.parse(DEFAULT_CONTACT)).toEqual(DEFAULT_CONTACT));
  it("keeps the phone as written and tidies the email", () => {
    expect(contactDetailsSchema.parse({ phone: " +91 (63543) 94156 ", email: " Info@GoAbroadly.in " })).toEqual({ phone: "+91 (63543) 94156", email: "info@goabroadly.in" });
  });
  it.each([[{ phone: "12345" }], [{ phone: "+91 7096 abc 77568" }], [{ phone: "1234567890123456" }], [{ email: "not-an-email" }]])("refuses %o", change => {
    expect(contactDetailsSchema.safeParse({ ...DEFAULT_CONTACT, ...change }).success).toBe(false);
  });
  it("falls back to the default when nothing valid is stored", () => expect(readContactDetails({ phone: "1" })).toBe(DEFAULT_CONTACT));
  it("makes a dialling link", () => {
    expect(telHref("+91 70961 77568")).toBe("tel:+917096177568");
    expect(telHref("079-2685 0000")).toBe("tel:07926850000");
  });
});
