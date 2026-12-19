import { describe, expect, it } from "vitest";
import { consultationSchemaFor, contactSchemaFor, firstIssue, todayInIndia } from "./forms";

// the choices come from the database; these stand in for the published countries and services and the time slots
const contactSchema = contactSchemaFor({ countries: ["Canada", "Ireland"], services: ["Visa Filing", "SOP Writing"] });
const consultationSchema = consultationSchemaFor({ times: ["10:00 AM", "02:30 PM"] });

const contact = { name: "Asha Patel", email: "asha@example.com", phone: "98765 43210", country: "Canada", service: "Visa Filing", message: "Hello" };
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const booking = { fullName: "Asha Patel", email: "asha@example.com", phone: "+91 9876543210", preferredDate: inDays(3), preferredTime: "10:00 AM", notes: "" };

describe("contactSchema", () => {
  it("accepts what the contact form sends", () => expect(contactSchema.safeParse(contact).success).toBe(true));
  it.each([
    [{ email: "nope" }, "Please enter a valid email address"],
    [{ phone: "12345" }, "Please enter a valid phone number"],
    [{ phone: "+++++++++++" }, "Please enter a valid phone number"],
    [{ country: "Mars" }, "Please choose a country"],
    [{ service: "Anything" }, "Please choose a service"],
    [{ name: "A" }, "Full name must be at least 2 characters"],
    [{ message: "   " }, "Please write a message"],
  ])("refuses %o", (change, message) => {
    const r = contactSchema.safeParse({ ...contact, ...change });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstIssue(r.error)).toBe(message);
  });
  it("only accepts what was offered, exactly as offered", () => {
    expect(contactSchema.safeParse({ ...contact, country: "canada" }).success).toBe(false);
    expect(contactSchema.parse({ ...contact, country: " Canada " }).country).toBe("Canada");
    expect(contactSchema.safeParse({ ...contact, service: undefined }).success).toBe(false);
  });
  it("lets the honeypot through so the server can drop the post quietly", () => {
    expect(contactSchema.parse({ ...contact, company: "Acme" }).company).toBe("Acme");
  });
});

describe("consultationSchema", () => {
  it("accepts what the booking forms send", () => expect(consultationSchema.safeParse(booking).success).toBe(true));
  it("refuses a day already past in India", () => {
    expect(consultationSchema.safeParse({ ...booking, preferredDate: inDays(-2) }).success).toBe(false);
  });
  it("accepts today in India (a visitor's tomorrow can be our today)", () => {
    expect(consultationSchema.safeParse({ ...booking, preferredDate: todayInIndia() }).success).toBe(true);
  });
  it("only accepts the offered time slots", () => {
    expect(consultationSchema.safeParse({ ...booking, preferredTime: "3 AM" }).success).toBe(false);
    expect(consultationSchema.safeParse({ ...booking, preferredTime: "09:00 AM" }).success).toBe(false);
    expect(consultationSchema.safeParse({ ...booking, preferredTime: "02:30 PM" }).success).toBe(true);
  });
  it("treats notes as optional", () => {
    const { notes: _, ...rest } = booking;
    expect(consultationSchema.parse(rest).notes).toBe("");
  });
});
