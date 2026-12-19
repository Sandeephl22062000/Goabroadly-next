import "server-only";
import type { RequestKind } from "../request-kinds";
import { indiaDayAsUtc, indiaMinutes, indiaStampParts, isUpcoming, refOf, sourceLabel, statusLabel, type ReportRow } from "./common";

// The columns of the Excel sheet and the CSV file (the PDF lays the same facts out in fewer, richer columns).
// Dates are separate from times so each can be sorted and filtered: in Excel the date is a real date and the time a
// real time of day, both India time; in the CSV they are YYYY-MM-DD and HH:MM.

type Value = string | number | Date | null;
export type SheetColumn = {
  header: string;
  width: number;
  get: (r: ReportRow, at: Date) => Value;
  csv?: (r: ReportRow, at: Date) => string;
  numFmt?: string;
  wrap?: boolean;
  look?: "ref" | "status" | "email" | "strong";
};

const DATE_FMT = "ddd, dd mmm yyyy";
const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

const start: SheetColumn[] = [
  { header: "Ref", width: 12, get: r => refOf(r), look: "ref" },
  { header: "Date received", width: 18, numFmt: DATE_FMT, get: r => indiaDayAsUtc(r.createdAt), csv: r => indiaStampParts(r.createdAt)[0] },
  { header: "Time received (IST)", width: 13, numFmt: "h:mm AM/PM", get: r => indiaMinutes(r.createdAt) / 1440, csv: r => indiaStampParts(r.createdAt)[1] },
  { header: "Status", width: 11, get: r => statusLabel(r.status), look: "status" },
  { header: "Name", width: 24, get: r => r.name, look: "strong" },
  { header: "Email", width: 30, get: r => r.email, look: "email" },
  { header: "Phone", width: 17, get: r => r.phone },
];

export const SHEET_COLUMNS: Record<RequestKind, SheetColumn[]> = {
  enquiries: [
    ...start,
    { header: "Country", width: 16, get: r => r.country },
    { header: "Service", width: 25, get: r => r.service },
    { header: "Message", width: 64, wrap: true, get: r => r.message },
    { header: "Received via", width: 20, get: r => sourceLabel(r.sourcePage) },
  ],
  bookings: [
    ...start,
    { header: "Preferred date", width: 18, numFmt: DATE_FMT, get: r => r.preferredDate, csv: r => ymd(r.preferredDate) },
    { header: "Preferred time", width: 14, get: r => r.preferredTime },
    { header: "Slot", width: 11, get: (r, at) => (r.preferredDate ? (isUpcoming(r, at) ? "Upcoming" : "Past") : null) },
    { header: "Notes", width: 60, wrap: true, get: r => r.notes },
    { header: "Booked via", width: 20, get: r => sourceLabel(r.sourcePage) },
  ],
};
