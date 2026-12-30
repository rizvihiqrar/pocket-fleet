// CSV export and import. The id is a column so printed QR labels still match after a restore.
import { makeCar } from './library';
import type { Car } from './types';

export const COLUMNS: (keyof Car)[] = ['id', 'name', 'series', 'year', 'toyNumber', 'barcode', 'colour', 'treasureHunt', 'status', 'quantity', 'notes'];

function escapeCell(v: unknown): string {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCsv(cars: Car[]): string {
  const lines = [COLUMNS.join(',')];
  for (const c of cars) lines.push(COLUMNS.map((k) => escapeCell(c[k])).join(','));
  return lines.join('\r\n') + '\r\n';
}

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((x) => x !== '')) rows.push(row);
  return rows;
}

// skipped lists the (1-based) file lines of rows without a name.
export function fromCsv(text: string): { cars: Car[]; skipped: number[] } {
  const rows = parseCsvRows(text);
  if (!rows.length) return { cars: [], skipped: [] };
  const header = rows[0].map((h) => h.trim());
  if (!header.includes('name')) throw new Error('This file has no name column. Is it a Hot Wheels Keeper export?');
  const cars: Car[] = [];
  const skipped: number[] = [];
  rows.slice(1).forEach((r, i) => {
    const o: Record<string, string> = {};
    header.forEach((h, j) => { o[h] = r[j] ?? ''; });
    if (!o.name.trim()) { skipped.push(i + 2); return; }
    cars.push(makeCar(o));
  });
  return { cars, skipped };
}

// Merge imported cars into the library by id; imported rows win.
export function mergeImport(existing: Car[], imported: Car[]): Car[] {
  const map = new Map(existing.map((c) => [c.id, c]));
  for (const c of imported) map.set(c.id, c);
  return [...map.values()];
}
