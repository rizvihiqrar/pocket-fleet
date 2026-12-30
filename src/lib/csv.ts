// CSV export and import. The id is a column so printed QR labels still match after a restore.
import { makeCar } from './library';
import type { Car } from './types';

export const COLUMNS: (keyof Car | 'collections')[] = ['id', 'name', 'series', 'year', 'toyNumber', 'barcode', 'colour', 'treasureHunt', 'status', 'quantity', 'notes', 'make', 'model', 'modelYear', 'line', 'vehicleType', 'condition', 'dateAcquired', 'price', 'tags', 'dateAdded', 'collections'];

function escapeCell(v: unknown): string {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// collectionsByCar: optional Map(carId -> names of the manual collections the car is in), written to the
// collections column. Automatic-collection rules travel only in the JSON backup.
export function toCsv(cars: Car[], collectionsByCar?: Map<string, string[]>): string {
  const lines = [COLUMNS.join(',')];
  for (const c of cars) lines.push(COLUMNS.map((k) => escapeCell(k === 'tags' ? c.tags.join('; ') : k === 'collections' ? (collectionsByCar?.get(c.id) ?? []).join('; ') : c[k])).join(','));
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
export function fromCsv(text: string): { cars: Car[]; skipped: number[]; memberships: Map<string, string[]> } {
  const rows = parseCsvRows(text);
  if (!rows.length) return { cars: [], skipped: [], memberships: new Map() };
  const header = rows[0].map((h) => h.trim());
  if (!header.includes('name')) throw new Error('This file has no name column. Is it a Pocket Fleet export?');
  const cars: Car[] = [];
  const skipped: number[] = [];
  const memberships = new Map<string, string[]>();
  rows.slice(1).forEach((r, i) => {
    const o: Record<string, string> = {};
    header.forEach((h, j) => { o[h] = r[j] ?? ''; });
    if (!o.name.trim()) { skipped.push(i + 2); return; }
    const car = makeCar(o);
    cars.push(car);
    const names = (o.collections ?? '').split(';').map((n) => n.trim()).filter(Boolean);
    if (names.length) memberships.set(car.id, names);
  });
  return { cars, skipped, memberships };
}

// Merge imported cars into the library by id; imported rows win.
export function mergeImport(existing: Car[], imported: Car[]): Car[] {
  const map = new Map(existing.map((c) => [c.id, c]));
  for (const c of imported) map.set(c.id, c);
  return [...map.values()];
}
