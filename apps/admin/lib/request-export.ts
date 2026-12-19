import "server-only";
import { z } from "zod";
import { readContactDetails } from "@ga/shared/contact";
import { SETTING_KEYS } from "@ga/shared/settings";
import { prisma } from "./db";
import { currentUser } from "./session";
import { countOf, type RequestKind } from "./request-kinds";
import { describeFilters, REPORT_FORMATS, reportCsv, reportFileName, reportPdf, reportSelect, reportXlsx, reportTitle, type ReportFormat } from "./reports";
import { requestQuery, requestWhere } from "./requests";

// the most rows one download holds (the PDF lists fewer, see PDF_MAX_ROWS)
const MAX_ROWS = 10_000;
const formatParam = z.enum(Object.keys(REPORT_FORMATS) as [ReportFormat, ...ReportFormat[]]).catch("xlsx");

/**
 * The GET handler of /enquiries/export and /bookings/export: ?format=xlsx|pdf|csv plus the list's filters
 * (status, q, from, to). Any signed-in user may download; each download is written to the activity log.
 */
export function requestExport(kind: RequestKind) {
  return async function GET(req: Request): Promise<Response> {
    const user = await currentUser();
    if (!user || user.mustChangePassword) return new Response("Not signed in", { status: 401 });
    const params = new URL(req.url).searchParams;
    const format = formatParam.parse(params.get("format"));
    const f = requestQuery.parse(Object.fromEntries(params));
    const [rows, contact] = await Promise.all([
      prisma.inquiry.findMany({ where: requestWhere(kind, f), orderBy: { createdAt: "desc" }, take: MAX_ROWS, select: reportSelect }),
      prisma.setting.findUnique({ where: { key: SETTING_KEYS.contactDetails }, select: { value: true } }),
    ]);

    const report = { kind, rows, filters: describeFilters(f), by: user.name, at: new Date(), contact: readContactDetails(contact?.value) };
    const body = format === "pdf" ? await reportPdf(report) : format === "csv" ? reportCsv(report) : await reportXlsx(report);
    await prisma.auditLog.create({
      data: { userId: user.id, action: "export", entityType: "Inquiry", summary: `Downloaded the ${reportTitle(kind).toLowerCase()} as ${REPORT_FORMATS[format].label} (${countOf(kind, rows.length)})` },
    });
    return new Response(body, {
      headers: {
        "Content-Type": REPORT_FORMATS[format].type,
        "Content-Disposition": `attachment; filename="${reportFileName(kind, format, report.at)}"`,
        "Cache-Control": "no-store",
      },
    });
  };
}
