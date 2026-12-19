import "server-only";
import type PdfPrinter from "pdfmake";
import type { Column, Content, ContentTable, ContentText, CustomTableLayout, TableCell, TDocumentDefinitions } from "pdfmake/interfaces";
import { countOf, REQUEST_KINDS, type RequestKind } from "../request-kinds";
import { brandAssets, LOGO_RATIO } from "./assets";
import {
  BRAND, calendarDay, contactLine, indiaDay, indiaMoment, indiaTime, indiaWeekday, isUpcoming, periodOf, refOf, reportTitle,
  sourceLabel, STATUS_STYLE, statusLabel, summarize, type Bytes, type Report, type ReportRow, type Summary,
} from "./common";

// The PDF report, in the website's look: a night-blue header band with the logo, the report's details, the figures as
// cards, the breakdowns as bars, then every request with its date, weekday and time (India time) and reference.
// A4 landscape, Inter for text and Sora for headings (the website's fonts).

// how many requests the PDF lists (a printable report; the Excel file has every row)
export const PDF_MAX_ROWS = 2000;
const CELL_MAX = 900;
const PAGE_W = 841.89, MARGIN_X = 36, CONTENT_W = PAGE_W - 2 * MARGIN_X, BAND_H = 128;

let printerReady: Promise<PdfPrinter> | undefined;
function loadPrinter(): Promise<PdfPrinter> {
  return (printerReady ??= (async () => {
    const [{ default: Printer }, a] = await Promise.all([import("pdfmake"), brandAssets()]);
    return new Printer({
      Inter: { normal: a.interRegular, bold: a.interSemiBold, italics: a.interRegular, bolditalics: a.interSemiBold },
      Sora: { normal: a.soraSemiBold, bold: a.soraSemiBold, italics: a.soraSemiBold, bolditalics: a.soraSemiBold },
    });
  })().catch(err => { printerReady = undefined; throw err; }));
}

async function render(doc: TDocumentDefinitions): Promise<Bytes> {
  const pdf = (await loadPrinter()).createPdfKitDocument(doc);
  const chunks: Buffer[] = [];
  const done = new Promise<Bytes>((resolve, reject) => {
    pdf.on("data", (c: Buffer) => chunks.push(c));
    pdf.on("end", () => resolve(new Uint8Array(Buffer.concat(chunks))));
    pdf.on("error", reject);
  });
  pdf.end();
  return done;
}

const clip = (s: string | null) => (!s ? "—" : s.length > CELL_MAX ? `${s.slice(0, CELL_MAX)}…` : s);
const noLines = { hLineWidth: () => 0, vLineWidth: () => 0 };
const label = (text: string, color: string = BRAND.faint): ContentText => ({ text: text.toUpperCase(), fontSize: 6.5, bold: true, color, characterSpacing: 0.8 });

/** A status label on its tint (as highlighted text: a striped row's fill would cover a nested table's fill). */
function badge(text: string, ink: string, tint: string): ContentText {
  return { text: `\u00A0\u00A0${text.toUpperCase()}\u00A0\u00A0`, fontSize: 6.5, bold: true, color: ink, background: tint, characterSpacing: 0.5, lineHeight: 1.6 };
}

// ── page 1: header band, details, figures, breakdowns ──

function band(kind: RequestKind, at: Date, by: string): Content {
  return {
    columns: [
      { width: 160, stack: [{ image: "logoOnDark", width: 150 }, { ...label("Admin report", BRAND.glow), margin: [2, 8, 0, 0] }] },
      {
        width: "*", alignment: "right",
        stack: [
          { text: reportTitle(kind), font: "Sora", fontSize: 22, color: "#FFFFFF" },
          { text: `Generated ${indiaDay(at)} at ${indiaTime(at)} (India time)  ·  Prepared by ${by}`, fontSize: 8.5, color: "#9AA6C7", margin: [0, 4, 0, 0] },
        ],
      },
    ],
  };
}

function detailsCard(report: Report, summary: Summary): Content {
  const cells: [string, string][] = [
    ["Reporting period", periodOf(report)], ["Status", report.filters.status], ["Search", report.filters.search ?? "None"], ["Records", summary.total],
  ];
  return {
    margin: [0, 34, 0, 14],
    table: { widths: ["*", "*", "*", "*"], body: [cells.map(([l, v]) => ({ stack: [label(l), { text: v, fontSize: 9.5, bold: true, color: BRAND.ink, margin: [0, 3, 0, 0] }], margin: [10, 8, 10, 8] }))] },
    layout: {
      fillColor: () => BRAND.panel,
      hLineWidth: () => 0.75, vLineWidth: () => 0.75, hLineColor: () => BRAND.panelEdge, vLineColor: () => BRAND.panelEdge,
    },
  };
}

const TONE = {
  navy: { fill: BRAND.navy, num: "#FFFFFF", text: "#C9D3EE", note: "#8E9BC4" },
  orange: { fill: "#FFF1E7", num: "#E2631B", text: BRAND.ink, note: BRAND.faint },
  blue: { fill: "#EAF0FF", num: BRAND.blue, text: BRAND.ink, note: BRAND.faint },
  grey: { fill: "#F1F3F7", num: BRAND.muted, text: BRAND.ink, note: BRAND.faint },
  glow: { fill: "#E3FAFD", num: BRAND.glowInk, text: BRAND.ink, note: BRAND.faint },
} as const;

function figures(summary: Summary): Content {
  return {
    columnGap: 10,
    margin: [0, 0, 0, 16],
    columns: summary.figures.map(f => {
      const t = TONE[f.tone];
      return {
        width: "*",
        table: {
          widths: ["*"],
          body: [[{
            stack: [
              { text: String(f.value), font: "Sora", fontSize: 20, color: t.num },
              { text: f.label, fontSize: 8, bold: true, color: t.text, margin: [0, 2, 0, 0] },
              { text: f.note ?? " ", fontSize: 7, color: t.note },
            ],
            margin: [12, 9, 12, 9],
          }]],
        },
        layout: { ...noLines, fillColor: () => t.fill },
      };
    }),
  };
}

const BAR_W = 120;
function breakdown(title: string, tally: Summary["groups"][number]["tally"], total: number): Column {
  const top = tally.slice(0, 6), rest = tally.slice(6).reduce((n, t) => n + t.count, 0);
  const lines = rest ? [...top, { label: `${tally.length - 6} others`, count: rest }] : top;
  const max = Math.max(...lines.map(l => l.count), 1);
  return {
    width: "*",
    stack: [
      { text: title, font: "Sora", fontSize: 10.5, color: BRAND.navy, margin: [0, 0, 0, 6] },
      {
        table: {
          widths: ["*", BAR_W, 22, 28],
          body: lines.map(l => [
            { text: l.label, fontSize: 8.5, color: BRAND.ink },
            { canvas: [{ type: "rect", x: 0, y: 3, w: BAR_W, h: 6, r: 3, color: "#E8EDF8" }, { type: "rect", x: 0, y: 3, w: Math.max(3, (BAR_W * l.count) / max), h: 6, r: 3, color: BRAND.blue }] },
            { text: String(l.count), fontSize: 8.5, bold: true, alignment: "right" },
            { text: `${Math.round((100 * l.count) / total)}%`, fontSize: 8, color: BRAND.muted, alignment: "right" },
          ]),
        },
        layout: { ...noLines, paddingLeft: () => 0, paddingRight: () => 6, paddingTop: () => 3, paddingBottom: () => 3 },
      },
    ],
  };
}

// ── the records ──

function receivedCell(r: ReportRow): TableCell {
  return {
    stack: [
      { text: indiaDay(r.createdAt), bold: true },
      { text: `${indiaWeekday(r.createdAt)}, ${indiaTime(r.createdAt)}`, color: BRAND.muted },
      { text: `Ref ${refOf(r)}`, fontSize: 6.5, color: BRAND.faint, margin: [0, 2, 0, 0] },
    ],
  };
}
const personCell = (r: ReportRow): TableCell => ({
  stack: [
    { text: r.name, bold: true, fontSize: 8.5 },
    { text: r.email, color: BRAND.blue, link: `mailto:${r.email}` },
    { text: r.phone, color: BRAND.muted },
  ],
});
const statusCell = (r: ReportRow): TableCell => badge(statusLabel(r.status), STATUS_STYLE[r.status].ink, STATUS_STYLE[r.status].tint);

function recordsTable(kind: RequestKind, rows: ReportRow[], at: Date): ContentTable {
  const enquiries = kind === "enquiries";
  const head = enquiries
    ? ["#", "Received", "Enquirer", "Interested in", "Message", "Status"]
    : ["#", "Received", "Client", "Consultation slot", "Notes", "Booked via", "Status"];
  const widths = enquiries ? [16, 82, 150, 112, "*", 58] : [16, 82, 150, 98, "*", 90, 58];
  const body: TableCell[][] = rows.map((r, i) => {
    const no: TableCell = { text: String(i + 1), color: BRAND.faint, fontSize: 7.5 };
    if (enquiries) {
      return [no, receivedCell(r), personCell(r),
        { stack: [{ text: r.country ?? "—", bold: true }, { text: r.service ?? "—", color: BRAND.muted }] },
        { text: clip(r.message) }, statusCell(r)];
    }
    const upcoming = isUpcoming(r, at);
    return [no, receivedCell(r), personCell(r),
      {
        stack: [
          { text: r.preferredDate ? calendarDay(r.preferredDate) : "—", bold: true },
          { text: r.preferredTime ?? "—", color: BRAND.muted },
          ...(r.preferredDate ? [{ text: upcoming ? "UPCOMING" : "PAST", fontSize: 6.5, bold: true, characterSpacing: 0.5, color: upcoming ? BRAND.glowInk : BRAND.faint, margin: [0, 2, 0, 0] } as Content] : []),
        ],
      },
      { text: clip(r.notes) }, { text: sourceLabel(r.sourcePage), color: BRAND.muted }, statusCell(r)];
  });
  const layout: CustomTableLayout = {
    fillColor: (i: number) => (i === 0 ? BRAND.navy : i % 2 === 0 ? BRAND.zebra : null),
    hLineWidth: (i: number) => (i <= 1 ? 0 : 0.5),
    hLineColor: () => BRAND.line,
    vLineWidth: () => 0,
    paddingLeft: () => 6, paddingRight: () => 6,
    paddingTop: (i: number) => (i === 0 ? 7 : 6), paddingBottom: (i: number) => (i === 0 ? 6 : 6),
  };
  return {
    table: {
      headerRows: 1, dontBreakRows: true, widths,
      body: [head.map(h => ({ text: h.toUpperCase(), fontSize: 7, bold: true, color: "#FFFFFF", characterSpacing: 0.6 })), ...body],
    },
    layout,
  };
}

export async function reportPdf(report: Report): Promise<Bytes> {
  const { kind, rows, by, at } = report;
  const k = REQUEST_KINDS[kind], title = reportTitle(kind), summary = summarize(report);
  const shown = rows.slice(0, PDF_MAX_ROWS);
  const { logoOnDark, logoOnLight } = await brandAssets();
  const dataUrl = (b: Buffer) => `data:image/png;base64,${b.toString("base64")}`;

  const doc: TDocumentDefinitions = {
    pageSize: "A4",
    pageOrientation: "landscape",
    pageMargins: [MARGIN_X, 46, MARGIN_X, 52],
    info: { title: `GoAbroadly ${title}`, author: by, creator: "GoAbroadly admin", subject: `${summary.total}, ${periodOf(report)}` },
    images: { logoOnDark: dataUrl(logoOnDark), logoOnLight: dataUrl(logoOnLight) },
    defaultStyle: { font: "Inter", fontSize: 8, color: BRAND.ink, lineHeight: 1.2 },
    // page 1: the night-blue band with an orange rule; later pages: a thin band of the same
    background: (page: number) => ({
      canvas: page === 1
        ? [
          { type: "rect", x: 0, y: 0, w: PAGE_W, h: BAND_H, linearGradient: [BRAND.night, BRAND.navy2] },
          { type: "rect", x: 0, y: BAND_H, w: PAGE_W, h: 3, color: BRAND.orange },
        ]
        : [
          { type: "rect", x: 0, y: 0, w: PAGE_W, h: 6, color: BRAND.navy },
          { type: "rect", x: 0, y: 6, w: PAGE_W, h: 1.5, color: BRAND.orange },
        ],
    }),
    header: (page: number) => page === 1 ? null : ({
      margin: [MARGIN_X, 16, MARGIN_X, 0],
      columns: [
        { image: "logoOnLight", width: 76, height: 76 * LOGO_RATIO },
        { text: `${title}  ·  ${indiaMoment(at)} IST`, alignment: "right", fontSize: 7.5, color: BRAND.muted, margin: [0, 5, 0, 0] },
      ],
    }),
    footer: (page: number, pages: number) => ({
      margin: [MARGIN_X, 16, MARGIN_X, 0],
      stack: [
        { canvas: [{ type: "line", x1: 0, y1: 0, x2: CONTENT_W, y2: 0, lineWidth: 0.5, lineColor: BRAND.line }] },
        {
          margin: [0, 6, 0, 0], fontSize: 7, color: BRAND.faint,
          columns: [
            { text: contactLine(report.contact), width: "*" },
            { text: "Confidential: contains personal data", width: "auto", margin: [0, 0, 24, 0] },
            { text: `Page ${page} of ${pages}`, width: 60, alignment: "right" },
          ],
        },
      ],
    }),
    content: [
      band(kind, at, by),
      detailsCard(report, summary),
      figures(summary),
      ...(rows.length > 0 ? [{ columns: summary.groups.map(g => breakdown(g.title, g.tally, rows.length)), columnGap: 36, margin: [0, 0, 0, 4] } as Content] : []),
      {
        margin: [0, 16, 0, 8],
        columns: [
          { width: 4, canvas: [{ type: "rect", x: 0, y: 1, w: 4, h: 14, r: 2, color: BRAND.orange }] },
          { width: "*", text: kind === "enquiries" ? "Enquiry records" : "Booking records", font: "Sora", fontSize: 13, color: BRAND.navy, margin: [8, 0, 0, 0] },
          { width: "auto", text: "Newest first · times in India time (IST)", fontSize: 7.5, color: BRAND.muted, margin: [0, 4, 0, 0] },
        ],
      },
      ...(rows.length > shown.length
        ? [{ text: `This PDF lists the newest ${PDF_MAX_ROWS} of ${countOf(kind, rows.length)}. Download the Excel file for all of them.`, color: BRAND.orangeInk, margin: [0, 0, 0, 8] } as Content]
        : []),
      rows.length === 0
        ? { text: `No ${k.many} match these filters.`, color: BRAND.muted, italics: true, margin: [0, 6, 0, 0] }
        : recordsTable(kind, shown, at),
      { text: "End of report", alignment: "center", fontSize: 7, color: BRAND.faint, characterSpacing: 1, margin: [0, 16, 0, 0] },
    ],
  };
  return render(doc);
}


