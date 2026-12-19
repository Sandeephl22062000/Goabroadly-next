import { describe, expect, it } from "vitest";
import { Workbook } from "exceljs";
import { describeFilters, periodOf, refOf, reportCsv, reportFileName, reportPdf, reportXlsx, type Report, type ReportRow } from "@/lib/reports";
import { requestQuery } from "@/lib/requests";

const base: ReportRow = {
  id: "cmxubn9m50000tw1cncu3lxx3", createdAt: new Date("2026-12-19T10:35:00Z"), status: "NEW", name: "Asha Patel", email: "asha@example.com",
  phone: "+91 98765 43210", country: null, service: null, message: null, preferredDate: null, preferredTime: null, notes: null, sourcePage: "/contact",
};
const enquiry: ReportRow = { ...base, country: "Canada", service: "Visa Filing", message: "=HYPERLINK(\"http://x\")\nSecond line" };
const booking: ReportRow = { ...base, status: "READ", preferredDate: new Date("2026-12-24T00:00:00Z"), preferredTime: "02:30 PM", notes: "MSc in the UK", sourcePage: "/free-assessment" };
const at = new Date("2026-12-19T20:00:00Z"); // already 20 December in India
const report = (kind: Report["kind"], rows: ReportRow[], q = {}): Report => ({ kind, rows, filters: describeFilters(requestQuery.parse(q)), by: "Test admin", at, contact: { phone: "+91 70961 77568", email: "info@goabroadly.in" } });

describe("report details", () => {
  it("describe the filters", () => {
    expect(describeFilters(requestQuery.parse({ status: "ARCHIVED", q: "asha", from: "2026-12-01", to: "2026-12-19" })))
      .toEqual({ status: "Archived", search: "\"asha\"", period: "1 Dec 2026 – 19 Dec 2026" });
    expect(describeFilters(requestQuery.parse({}))).toEqual({ status: "Open (not archived)", search: null, period: null });
  });
  it("cover the date filter, or else the first and last request", () => {
    expect(periodOf(report("enquiries", [enquiry, { ...enquiry, createdAt: new Date("2026-12-02T05:00:00Z") }]))).toBe("2 Dec 2026 – 19 Dec 2026");
    expect(periodOf(report("enquiries", [], { from: "2026-12-01" }))).toBe("From 1 Dec 2026");
    expect(periodOf(report("enquiries", []))).toBe("All dates");
  });
  it("name files by the day in India, and give each request a short reference", () => {
    expect(reportFileName("bookings", "xlsx", at)).toBe("goabroadly-consultation-bookings-2026-12-20.xlsx");
    expect(refOf(base)).toBe("NCU3LXX3");
  });
});

describe("CSV", () => {
  it("has the module's columns, date and time apart in India time, and formulas kept as text", () => {
    const [headLine, row] = reportCsv(report("enquiries", [enquiry])).replace(/^\uFEFF/, "").split("\r\n");
    expect(headLine).toBe("Ref,Date received,Time received (IST),Status,Name,Email,Phone,Country,Service,Message,Received via");
    expect(row).toMatch(/^NCU3LXX3,2026-12-19,16:05,New,Asha Patel,/);
    expect(row).toContain("\"'=HYPERLINK(\"\"http://x\"\")\nSecond line\",Contact page");
    expect(reportCsv(report("bookings", [booking]))).toContain("Preferred date,Preferred time,Slot,Notes,Booked via");
    expect(reportCsv(report("bookings", [booking]))).toContain("2026-12-24,02:30 PM,Upcoming,MSc in the UK,Free Assessment page");
  });
});

describe("Excel", () => {
  it("has a branded summary and a data sheet with real dates and times, text left as text", async () => {
    const wb = new Workbook();
    await wb.xlsx.load((await reportXlsx(report("bookings", [booking, { ...booking, id: "x".repeat(25), notes: "=1+1", status: "NEW" }]))) as never);
    const [summary, data] = wb.worksheets;
    expect(summary?.name).toBe("Summary");
    expect(summary?.getCell("C1").value).toBe("Consultation bookings report");
    expect(summary?.getColumn(2).values).toContain("2 bookings");
    expect(data?.name).toBe("Consultation bookings");
    expect(data?.getRow(5).values).toEqual([undefined, "Ref", "Date received", "Time received (IST)", "Status", "Name", "Email", "Phone", "Preferred date", "Preferred time", "Slot", "Notes", "Booked via"]);
    expect(data?.getCell("B6").value).toEqual(new Date("2026-12-19T00:00:00Z"));
    // 16:05 in India, as a time of day (Excel's times count from 30 Dec 1899)
    expect(data?.getCell("C6").value).toEqual(new Date("1899-12-30T16:05:00Z"));
    expect(data?.getCell("C6").numFmt).toBe("h:mm AM/PM");
    expect(data?.getCell("F6").value).toEqual({ text: "asha@example.com", hyperlink: "mailto:asha@example.com" });
    expect(data?.getCell("J6").value).toBe("Upcoming");
    expect(data?.getCell("K7").value).toBe("=1+1");
    expect(data?.getCell("K7").formula).toBeUndefined();
    expect(wb.getImage(0)?.extension).toBe("png"); // the logo
  });
});

describe("PDF", () => {
  it("renders a report with the website's fonts, also an empty one", async () => {
    const pdf = Buffer.from(await reportPdf(report("enquiries", [enquiry, { ...enquiry, status: "ARCHIVED", country: "Ireland" }])));
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    const text = pdf.toString("latin1");
    expect(text).toMatch(/Inter-SemiBold|Inter/);
    expect(text).toMatch(/Sora/);
    expect(Buffer.from(await reportPdf(report("bookings", [booking]))).subarray(0, 5).toString()).toBe("%PDF-");
    expect(Buffer.from(await reportPdf(report("bookings", []))).subarray(0, 5).toString()).toBe("%PDF-");
  }, 30_000);
});
