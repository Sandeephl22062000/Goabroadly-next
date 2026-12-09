// One CSV cell. Quoted when needed; a value a spreadsheet would run as a formula (starting with = + - @, tab or
// carriage return) gets a leading apostrophe so it stays plain text.
export function csvCell(v: unknown): string {
  let s = v instanceof Date ? v.toISOString() : v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
