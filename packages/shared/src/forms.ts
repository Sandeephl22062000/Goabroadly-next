// What the public forms may send. Checked in the browser (to show messages) and again by the API route handlers.
import { z } from "zod";
import { CONSULTATION_TIMES, CONTACT_COUNTRY_OPTIONS, SERVICE_OPTIONS } from "./constants";

// Bots fill every field; people never see this one. Any value means the post is dropped (quietly, with a 200).
export const HONEYPOT_FIELD = "company";

const name = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters")
  .max(100, "Please keep your name under 100 characters");
const email = z
  .string()
  .trim()
  .max(200)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email address");
// the forms accept 10–15 digits, spaces and + (the home form is stricter in the browser: 10-digit Indian mobiles)
const phone = z
  .string()
  .trim()
  .regex(/^[0-9+ ]{10,15}$/, "Please enter a valid phone number")
  .refine(v => v.replace(/\D/g, "").length >= 10, "Please enter a valid phone number");
const honeypot = z.string().max(500).optional();

export const contactSchema = z.object({
  name,
  email,
  phone,
  country: z.enum(CONTACT_COUNTRY_OPTIONS, { error: "Please choose a country" }),
  service: z.enum(SERVICE_OPTIONS, { error: "Please choose a service" }),
  message: z.string().trim().min(1, "Please write a message").max(5000, "Please keep your message under 5,000 characters"),
  [HONEYPOT_FIELD]: honeypot,
});
export type ContactSubmission = z.infer<typeof contactSchema>;

/** Today's date in India (YYYY-MM-DD): the earliest day a consultation can be asked for is the day after. */
export const todayInIndia = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

// the field names the home page's booking form has always posted to /api/consultation
export const consultationSchema = z.object({
  fullName: name,
  email,
  phone,
  // a visitor's "tomorrow" can be our "today" across time zones, so the server only refuses days already past in India
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a preferred date")
    .refine(d => d >= todayInIndia(), "Please choose a date from tomorrow onwards"),
  preferredTime: z.enum(CONSULTATION_TIMES, { error: "Please select a preferred time slot" }),
  notes: z.string().trim().max(2000, "Please keep your notes under 2,000 characters").optional().default(""),
  [HONEYPOT_FIELD]: honeypot,
});
export type ConsultationSubmission = z.infer<typeof consultationSchema>;

/** The first message of a failed check, for the forms' single status line. */
export const firstIssue = (e: z.ZodError): string => e.issues[0]?.message ?? "Please check the form and try again.";
