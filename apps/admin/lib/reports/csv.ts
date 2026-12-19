import "server-only";
import { csvCell } from "../csv";
import type { Report } from "./common";
import { SHEET_COLUMNS } from "./columns";

/** The list as plain CSV, for other tools: the Excel sheet's columns, one row per request. */
export function reportCsv({ kind, rows, at }: Report): string {
  const cols = SHEET_COLUMNS[kind];
  const lines = [
    cols.map(c => csvCell(c.header)).join(","),
    ...rows.map(r => cols.map(c => csvCell(c.csv ? c.csv(r, at) : c.get(r, at))).join(",")),
  ];
  // a byte-order mark so Excel reads the file as UTF-8
  return "﻿" + lines.join("\r\n");
}
