// The home page's WhatsApp button, edited in the admin (WhatsApp button) and stored as one setting
// (SETTING_KEYS.whatsapp). One tap opens a WhatsApp chat with the number and a short ready-made message. A missing or
// broken value falls back to DEFAULT_WHATSAPP.
import { z } from "zod";

const text = (max: number, what: string) => z.string().trim().min(1, `Please write ${what}`).max(max, `Please keep it under ${max} characters`);

export const whatsappSchema = z.object({
  // country code and number, digits only (spaces, dashes, brackets and a leading + are dropped)
  number: z.string().transform(v => v.replace(/[\s()+-]/g, "")).pipe(z.string().regex(/^\d{8,15}$/, "Country code and number, digits only, e.g. 917096177568")),
  // the message the visitor's WhatsApp opens with (they can change it before sending)
  message: text(500, "the message"),
  // the button's name for screen readers, and the label shown beside it on hover
  label: text(60, "the label"),
});
export type WhatsAppButton = z.output<typeof whatsappSchema>;
export type WhatsAppButtonInput = z.input<typeof whatsappSchema>;

export const DEFAULT_WHATSAPP: WhatsAppButton = {
  number: "917096177568",
  message: "Hi GoAbroadly, I'd like to make an enquiry about studying abroad.",
  label: "Chat with us on WhatsApp",
};

/** A stored value, or the default when there is none or it no longer passes the check. */
export function readWhatsApp(value: unknown): WhatsAppButton {
  const r = whatsappSchema.safeParse(value);
  return r.success ? r.data : DEFAULT_WHATSAPP;
}

/** The link that opens a WhatsApp chat with the number, the message already typed. */
export const whatsappLink = ({ number, message }: Pick<WhatsAppButton, "number" | "message">): string =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
