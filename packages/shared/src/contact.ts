// The business's phone number and email address, shown across the site (Contact page, every footer, the enquiry
// form's thank-you message) and on the admin's PDF reports. Edited in the admin (Contact details) and stored as one
// setting (SETTING_KEYS.contactDetails); a missing or broken value falls back to DEFAULT_CONTACT.
import { z } from "zod";

export const contactDetailsSchema = z.object({
  // as it should be shown, e.g. "+91 70961 77568": digits, spaces, dashes, brackets and a leading +
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{8,24}$/, "Use digits, spaces and an optional leading +, e.g. +91 70961 77568")
    .refine(v => { const n = v.replace(/\D/g, "").length; return n >= 8 && n <= 15; }, "A phone number has 8 to 15 digits"),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Please enter a valid email address")),
});
export type ContactDetails = z.output<typeof contactDetailsSchema>;
export type ContactDetailsInput = z.input<typeof contactDetailsSchema>;

export const DEFAULT_CONTACT: ContactDetails = { phone: "+91 70961 77568", email: "info@goabroadly.in" };

/** A stored value, or the default when there is none or it no longer passes the check. */
export function readContactDetails(value: unknown): ContactDetails {
  const r = contactDetailsSchema.safeParse(value);
  return r.success ? r.data : DEFAULT_CONTACT;
}

/** "+91 70961 77568" → "tel:+917096177568" */
export const telHref = (phone: string): string => `tel:${phone.trim().startsWith("+") ? "+" : ""}${phone.replace(/\D/g, "")}`;
export const mailHref = (email: string): string => `mailto:${email}`;
