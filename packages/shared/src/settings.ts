// Site settings edited in the admin (the Setting table: one row per key, its value checked by the schema here).
// A missing row means the default below, so a fresh database works before anyone has saved a setting.
import { z } from "zod";

export const SETTING_KEYS = {
  consultationTimes: "consultationTimes", whatsapp: "whatsapp", contactDetails: "contactDetails",
  // the Google profile's rating, review count and links, written by each reviews sync (google-reviews.ts); public
  googleReviews: "googleReviews",
  // the admin's link to Google: the encrypted refresh token, the chosen location, the last sync. Admin only: the site
  // never reads it (apps/admin/lib/google/connection.ts)
  googleConnection: "googleConnection",
} as const;

// ── consultation time slots (the booking forms on / and /free-assessment) ──

// "09:30 AM": the format the booking forms have always sent, and the one the check-in desk's clock reads
export const TIME_SLOT_PATTERN = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
export const DEFAULT_CONSULTATION_TIMES: readonly string[] = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

/** Minutes after midnight of a "09:30 AM" slot (null if it isn't one). */
export function slotMinutes(slot: string): number | null {
  const m = TIME_SLOT_PATTERN.exec(slot);
  if (!m) return null;
  const [h, min] = slot.slice(0, 5).split(":").map(Number) as [number, number];
  return ((h % 12) + (m[2] === "PM" ? 12 : 0)) * 60 + min;
}

/** "14:30" (a time input's value) → "02:30 PM"; null if it isn't a time. */
export function slotFromClock(hhmm: string): string | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]), h12 = h % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** "02:30 PM" → "14:30" (for a time input); "" if it isn't a slot. */
export function clockFromSlot(slot: string): string {
  const mins = slotMinutes(slot);
  return mins === null ? "" : `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

export const consultationTimesSchema = z
  .array(z.string().trim().regex(TIME_SLOT_PATTERN, "Use a time like 09:30 AM"))
  .min(1, "Offer at least one time slot")
  .max(24, "Offer at most 24 time slots")
  .refine(list => new Set(list).size === list.length, "Each time slot can only be listed once")
  // always earliest first, whatever order they were entered in
  .transform(list => [...list].sort((a, b) => (slotMinutes(a) ?? 0) - (slotMinutes(b) ?? 0)));

/** A stored value, or the default when there is none or it no longer passes the check. */
export function readConsultationTimes(value: unknown): string[] {
  const r = consultationTimesSchema.safeParse(value);
  return r.success ? r.data : [...DEFAULT_CONSULTATION_TIMES];
}
