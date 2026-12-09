import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const DATE_TIME = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const DATE = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
/** A moment in Indian time, e.g. "10 Dec 2026, 4:05 pm" */
export const formatDateTime = (d: Date | string): string => DATE_TIME.format(new Date(d));
/** A calendar day stored at 00:00 UTC, e.g. "11 Dec 2026" */
export const formatDay = (d: Date | string): string => DATE.format(new Date(d));
