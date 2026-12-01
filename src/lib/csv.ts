type CsvValue = string | number | boolean | Date | null | undefined;

// Spreadsheet apps execute cells starting with these as formulas (CSV
// injection), so such values get a leading apostrophe.
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function cell(value: CsvValue) {
  if (value === null || value === undefined) return "";
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (typeof value === "string" && FORMULA_PREFIX.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180 CSV with a UTF-8 BOM so Excel detects the encoding. */
export function toCsv(headers: string[], rows: CsvValue[][]) {
  const lines = [headers, ...rows].map((row) => row.map(cell).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}
