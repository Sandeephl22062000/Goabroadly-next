import "server-only";
import { Workbook, type Borders, type Worksheet } from "exceljs";
import { REQUEST_KINDS } from "../request-kinds";
import { brandAssets, LOGO_RATIO } from "./assets";
import { SHEET_COLUMNS } from "./columns";
import { BRAND, indiaMoment, periodOf, reportTitle, STATUS_STYLE, summarize, type Bytes, type Report } from "./common";

// The Excel workbook: a "Summary" sheet (the report's details, the figures and the breakdowns) and the data sheet
// (one row per request under a frozen, filterable header). Both carry the website's logo and colours, print on A4
// landscape and keep text as text (exceljs never turns a value starting with "=" into a formula).

const argb = (hex: string) => `FF${hex.replace("#", "").toUpperCase()}`;
const fill = (hex: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: argb(hex) } });
const thin = (hex: string) => ({ style: "thin" as const, color: { argb: argb(hex) } });
const underline: Partial<Borders> = { bottom: thin(BRAND.line) };
const HEADER_ROW = 5;

/** Rows 1–4 of a sheet: the logo, a title, a line of details and the orange rule of the website's headings. */
function banner(ws: Worksheet, logo: number, lastCol: number, title: string, details: string) {
  ws.getRow(1).height = 42;
  ws.getRow(2).height = 20;
  ws.getRow(3).height = 4;
  ws.getRow(4).height = 12;
  const w = 168;
  ws.addImage(logo, { tl: { col: 0.12, row: 0.22 }, ext: { width: w, height: w * LOGO_RATIO }, editAs: "oneCell" });
  ws.mergeCells(1, 3, 1, lastCol);
  Object.assign(ws.getCell(1, 3), { value: title, font: { bold: true, size: 18, color: { argb: argb(BRAND.navy) } }, alignment: { vertical: "middle" } });
  ws.mergeCells(2, 1, 2, lastCol);
  Object.assign(ws.getCell(2, 1), { value: details, font: { size: 9.5, color: { argb: argb(BRAND.muted) } }, alignment: { vertical: "middle", indent: 1 } });
  for (let c = 1; c <= lastCol; c++) ws.getCell(3, c).fill = fill(BRAND.orange);
}

function printSetup(ws: Worksheet, title: string, titleRows?: string) {
  ws.pageSetup = {
    paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.25, footer: 0.3 },
    ...(titleRows ? { printTitlesRow: titleRows } : {}),
  };
  ws.headerFooter = { oddFooter: `&L&8GoAbroadly · Confidential: personal data&C&8${title}&R&8Page &P of &N` };
}

/** A navy table header row, in the website's colours. */
function headRow(ws: Worksheet, row: number, labels: string[], firstCol = 1) {
  const r = ws.getRow(row);
  r.height = 24;
  labels.forEach((label, i) => Object.assign(r.getCell(firstCol + i), {
    value: label, fill: fill(BRAND.navy), font: { bold: true, size: 10, color: { argb: "FFFFFFFF" } },
    alignment: { vertical: "middle", indent: 1 }, border: { bottom: { style: "medium", color: { argb: argb(BRAND.orange) } } },
  }));
}

function sectionTitle(ws: Worksheet, row: number, text: string) {
  Object.assign(ws.getCell(row, 1), { value: text, font: { bold: true, size: 12, color: { argb: argb(BRAND.navy) } } });
  ws.getRow(row).height = 22;
}

export async function reportXlsx(report: Report): Promise<Bytes> {
  const { kind, rows, by, at, filters } = report;
  const k = REQUEST_KINDS[kind], title = reportTitle(kind), cols = SHEET_COLUMNS[kind], summary = summarize(report);
  const period = periodOf(report);
  const wb = new Workbook();
  wb.creator = "GoAbroadly admin";
  wb.company = "GoAbroadly";
  wb.title = title;
  wb.created = at;
  const logo = wb.addImage({ buffer: (await brandAssets()).logoOnLight as unknown as ArrayBuffer, extension: "png" });
  const details = `Generated ${indiaMoment(at)} (IST) by ${by}   ·   ${period}   ·   ${summary.total}`;

  // ── Summary ──
  const s = wb.addWorksheet("Summary", { views: [{ showGridLines: false }], properties: { tabColor: { argb: argb(BRAND.orange) } } });
  s.columns = [{ width: 30 }, { width: 16 }, { width: 12 }, { width: 34 }];
  banner(s, logo, 4, title, details);
  let row = HEADER_ROW;
  sectionTitle(s, row++, "Report details");
  const facts: [string, string][] = [
    ["Report", title], ["Generated (India time)", indiaMoment(at)], ["Prepared by", by], ["Reporting period", period],
    ["Status filter", filters.status], ["Search", filters.search ?? "None"], ["Records", summary.total],
  ];
  for (const [label, value] of facts) {
    s.mergeCells(row, 2, row, 4);
    Object.assign(s.getCell(row, 1), { value: label, font: { color: { argb: argb(BRAND.muted) } }, border: underline });
    Object.assign(s.getCell(row, 2), { value, font: { bold: true, color: { argb: argb(BRAND.ink) } }, border: underline });
    row++;
  }

  row++;
  sectionTitle(s, row++, "At a glance");
  for (const f of summary.figures) {
    Object.assign(s.getCell(row, 1), { value: f.label, font: { color: { argb: argb(BRAND.muted) } }, border: underline });
    Object.assign(s.getCell(row, 2), { value: f.value, font: { bold: true, size: 13, color: { argb: argb(f.tone === "orange" ? BRAND.orangeInk : f.tone === "blue" ? BRAND.blue : f.tone === "glow" ? BRAND.glowInk : BRAND.navy) } }, alignment: { horizontal: "left" }, border: underline });
    s.mergeCells(row, 3, row, 4);
    Object.assign(s.getCell(row, 3), { value: f.note ?? "", font: { size: 9, color: { argb: argb(BRAND.faint) } }, border: underline });
    row++;
  }

  for (const g of summary.groups) {
    if (rows.length === 0) break;
    row++;
    sectionTitle(s, row++, g.title);
    headRow(s, row++, [g.title.replace(/^By /, "").replace(/^\w/, c => c.toUpperCase()), "Count", "Share"]);
    const top = g.tally.slice(0, 15), rest = g.tally.slice(15).reduce((n, t) => n + t.count, 0);
    const lines = rest ? [...top, { label: `${g.tally.length - 15} others`, count: rest }] : top;
    lines.forEach((t, i) => {
      const r = s.getRow(row++);
      r.values = [t.label, t.count, t.count / rows.length];
      r.getCell(3).numFmt = "0%";
      for (let c = 1; c <= 3; c++) {
        r.getCell(c).border = underline;
        if (i % 2 === 1) r.getCell(c).fill = fill(BRAND.zebra);
        r.getCell(c).alignment = { indent: 1 };
      }
    });
  }
  printSetup(s, title);

  // ── the data ──
  const ws = wb.addWorksheet(k.title.slice(0, 31), {
    views: [{ state: "frozen", ySplit: HEADER_ROW, showGridLines: false }],
    properties: { tabColor: { argb: argb(BRAND.blue) } },
  });
  ws.columns = cols.map(c => ({ width: c.width }));
  banner(ws, logo, cols.length, title, details);
  headRow(ws, HEADER_ROW, cols.map(c => c.header));
  ws.autoFilter = { from: { row: HEADER_ROW, column: 1 }, to: { row: HEADER_ROW, column: cols.length } };

  rows.forEach((r, i) => {
    const xr = ws.getRow(HEADER_ROW + 1 + i);
    cols.forEach((c, j) => {
      const cell = xr.getCell(j + 1), v = c.get(r, at);
      cell.value = c.look === "email" && typeof v === "string" ? { text: v, hyperlink: `mailto:${v}` } : v ?? "";
      if (c.numFmt) cell.numFmt = c.numFmt;
      cell.alignment = { vertical: "top", wrapText: !!c.wrap, indent: 1 };
      cell.border = underline;
      if (i % 2 === 1) cell.fill = fill(BRAND.zebra);
      if (c.look === "strong") cell.font = { bold: true, color: { argb: argb(BRAND.ink) } };
      if (c.look === "email") cell.font = { color: { argb: argb(BRAND.blue) }, underline: true };
      if (c.look === "ref") cell.font = { name: "Consolas", size: 9, color: { argb: argb(BRAND.faint) } };
      if (c.look === "status") {
        const st = STATUS_STYLE[r.status];
        cell.fill = fill(st.tint);
        cell.font = { bold: true, size: 9, color: { argb: argb(st.ink) } };
        cell.alignment = { vertical: "top", horizontal: "center" };
      }
    });
  });
  if (rows.length === 0) {
    ws.mergeCells(HEADER_ROW + 1, 1, HEADER_ROW + 1, cols.length);
    Object.assign(ws.getCell(HEADER_ROW + 1, 1), { value: `No ${k.many} match these filters.`, font: { italic: true, color: { argb: argb(BRAND.muted) } }, alignment: { indent: 1 } });
  }
  printSetup(ws, title, `${HEADER_ROW}:${HEADER_ROW}`);

  return new Uint8Array(await wb.xlsx.writeBuffer());
}
