export interface CsvExportOptions {
  filename: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

export function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const needsQuotes = /[",\n\r;]/.test(raw);
  const escaped = raw.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function serializeCsv(
  headers: string[],
  rows: Array<Array<string | number>>,
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  // UTF-8 BOM ensures Excel (PT-BR) opens accents properly
  return `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
}

export function downloadCsv({ filename, headers, rows }: CsvExportOptions): void {
  const content = serializeCsv(headers, rows);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
