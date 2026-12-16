import { Manpower } from '../types';

export const DEFAULT_GSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1OdNgl9WG5jLZtZmnDcLcZ8oLIthl0Z7uQxGpfuIIU9k/edit?gid=543373153#gid=543373153';

export function buildGoogleSheetCsvUrl(sheetUrl: string): string {
  const idMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) {
    throw new Error('Link Google Sheets tidak valid.');
  }
  const spreadsheetId = idMatch[1];
  const gidMatch = sheetUrl.match(/[?#&]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  // Strip UTF-8 BOM if present
  const text = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

const SHEET_MONTH_MAP: Record<string, number> = {
  jan: 1,
  januari: 1,
  january: 1,
  feb: 2,
  februari: 2,
  february: 2,
  mar: 3,
  maret: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  juni: 6,
  june: 6,
  jul: 7,
  juli: 7,
  july: 7,
  aug: 8,
  agu: 8,
  agt: 8,
  agustus: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  okt: 10,
  oktober: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  des: 12,
  desember: 12,
  december: 12,
};

export function parseSheetJoinDateToISO(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';

  // Already ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // DD/MMM/YYYY or D-MMM-YYYY (e.g. "1/Mar/2026", "16/Dec/2025")
  const namedMatch = trimmed.match(/^(\d{1,2})[/\-\s]([a-zA-Z]+)[/\-\s](\d{2,4})$/);
  if (namedMatch) {
    const day = parseInt(namedMatch[1], 10);
    const monthKey = namedMatch[2].toLowerCase();
    let year = parseInt(namedMatch[3], 10);
    if (year < 100) year += 2000;
    const month = SHEET_MONTH_MAP[monthKey];
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // DD/MM/YYYY
  const numericMatch = trimmed.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
  if (numericMatch) {
    const day = parseInt(numericMatch[1], 10);
    const month = parseInt(numericMatch[2], 10);
    const year = parseInt(numericMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return '';
}

export async function fetchManpowerFromGoogleSheet(
  sheetUrl: string = DEFAULT_GSHEET_URL
): Promise<Manpower[]> {
  const csvUrl = buildGoogleSheetCsvUrl(sheetUrl);
  const response = await fetch(csvUrl, { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(
      `Gagal mengambil data Google Sheets (HTTP ${response.status}). Pastikan akses spreadsheet dibuka untuk publik.`
    );
  }

  const csvText = await response.text();
  if (
    csvText.trim().startsWith('<!DOCTYPE html') ||
    csvText.trim().startsWith('<html')
  ) {
    throw new Error(
      'Spreadsheet tidak dapat diakses publik. Pastikan izin berbagi disetel ke "Siapa saja yang memiliki link dapat melihat".'
    );
  }

  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('Data pada Google Sheets kosong.');
  }

  // Locate header row containing "Employee ID" and "Employee Name"
  let headerRowIndex = -1;
  let idColIndex = -1;
  let nameColIndex = -1;
  let lineDetailColIndex = -1;
  let joinDateColIndex = -1;

  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const normalized = rows[r].map((cell) => cell.trim().toLowerCase());
    const foundId = normalized.indexOf('employee id');
    const foundName = normalized.indexOf('employee name');
    if (foundId !== -1 && foundName !== -1) {
      headerRowIndex = r;
      idColIndex = foundId;
      nameColIndex = foundName;
      lineDetailColIndex = normalized.indexOf('line detail');
      joinDateColIndex = normalized.indexOf('join date');
      break;
    }
  }

  if (headerRowIndex === -1 || idColIndex === -1 || nameColIndex === -1) {
    throw new Error(
      'Kolom "Employee ID" dan "Employee Name" tidak ditemukan di spreadsheet.'
    );
  }

  const seenNiks = new Set<string>();
  const result: Manpower[] = [];

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const nik = (row[idColIndex] ?? '').trim();
    const nama = (row[nameColIndex] ?? '').trim();

    if (!nik || !nama) continue;
    if (seenNiks.has(nik)) continue;

    const lineDetail =
      lineDetailColIndex !== -1 ? (row[lineDetailColIndex] ?? '').trim() : '';
    const joinDateRaw =
      joinDateColIndex !== -1 ? (row[joinDateColIndex] ?? '').trim() : '';
    const joinDate = joinDateRaw ? parseSheetJoinDateToISO(joinDateRaw) : '';

    seenNiks.add(nik);
    result.push({
      nik,
      nama,
      ...(lineDetail ? { lineDetail } : {}),
      ...(joinDate ? { joinDate } : {}),
    });
  }

  return result;
}
