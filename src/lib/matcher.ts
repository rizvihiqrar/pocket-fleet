// Turns a scanned code or typed text into one answer. Rule: it never guesses silently.
// A weak signal gives "not-sure" with suggestions; the person always confirms.
// No OCR in v1: text comes from the keyboard ("type the toy number or name").
import { parseLabel } from './label';
import type { Car } from './types';

export type Outcome = 'match' | 'not-sure';
export interface MatchResult {
  outcome: Outcome;
  car: Car | null;
  via: 'label' | 'barcode' | 'toy-number' | null;
  reason: string;
  candidates: Car[];
}

const digitsOnly = (s: string) => s.replace(/\D/g, '');

// UPC-A is 12 digits and EAN-13 adds a leading 0 or country digit; compare the last 12.
export const barcodeKey = (s: string): string => digitsOnly(s).slice(-12);

export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

const notSure = (reason: string, candidates: Car[] = []): MatchResult => ({ outcome: 'not-sure', car: null, via: null, reason, candidates: candidates.slice(0, 5) });
const match = (car: Car, via: MatchResult['via'], reason: string): MatchResult => ({ outcome: 'match', car, via, reason, candidates: [] });

// A scanned code (QR label text or package barcode digits).
export function matchCode(text: string, cars: Car[]): MatchResult {
  const raw = String(text ?? '').trim();
  if (raw.startsWith('hwk:')) {
    const p = parseLabel(raw);
    if (!p.ok) return notSure('This label looks damaged or altered, so it is not trusted.');
    const car = cars.find((c) => c.id === p.id);
    return car ? match(car, 'label', 'Matched by its Pocket Fleet label.') : notSure('This is a Pocket Fleet label, but no car in this library has that id.');
  }
  const key = barcodeKey(raw);
  if (key.length === 12) {
    const pool = cars.filter((c) => c.barcode && barcodeKey(c.barcode) === key);
    if (pool.length === 1) return match(pool[0], 'barcode', 'Matched by the package barcode.');
    if (pool.length > 1) return notSure('Several cars share this package barcode. Pick the right one.', pool);
    return notSure('This barcode is not in your library yet.');
  }
  return notSure('Not a Pocket Fleet label or a package barcode.');
}

// Typed text: toy number first, then name. Never auto-picks from a name alone.
export function matchText(query: string, cars: Car[]): MatchResult {
  const q = query.trim().toLowerCase();
  if (!q) return notSure('Type a toy number or a name.');
  const compact = q.replace(/[\s-]/g, '');
  const exact = cars.filter((c) => c.toyNumber && c.toyNumber.toLowerCase().replace(/[\s-]/g, '') === compact);
  if (exact.length === 1) return match(exact[0], 'toy-number', 'Matched by toy number.');
  if (exact.length > 1) return notSure('Several cars share that toy number.', exact);
  const near = cars.filter((c) => c.toyNumber && compact.length >= 4 && editDistance(compact, c.toyNumber.toLowerCase().replace(/[\s-]/g, '')) === 1);
  const words = q.split(/\s+/).filter(Boolean);
  const byName = cars.filter((c) => words.every((w) => c.name.toLowerCase().includes(w)));
  const all = [...new Set([...near, ...byName])];
  if (all.length) return notSure('Pick the right car from these suggestions.', all);
  return notSure('Nothing here matches a car in your library.');
}
