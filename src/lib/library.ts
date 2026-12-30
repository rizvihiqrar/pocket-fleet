// Pure collection logic: no storage, no camera. Everything here is unit tested.
import type { Car, Condition, Line, Status, TreasureHunt, Verdict, VehicleType } from './types';

export const STATUSES: Status[] = ['owned', 'wishlist', 'none'];
export const TH_FLAGS: TreasureHunt[] = ['none', 'th', 'sth'];
export const LINES: { key: Line; label: string }[] = [{ key: 'Hot Wheels', label: 'Hot Wheels' }, { key: 'Matchbox', label: 'Matchbox' }, { key: 'Other', label: 'Other' }];
export const VEHICLE_TYPES: { key: VehicleType; label: string }[] = [{ key: 'car', label: 'Car' }, { key: 'truck', label: 'Truck' }, { key: 'van', label: 'Van' }, { key: 'bike', label: 'Bike' }, { key: 'other', label: 'Other' }];
export const CONDITIONS: { key: Condition; label: string }[] = [{ key: 'carded', label: 'Carded' }, { key: 'opened', label: 'Opened' }, { key: 'loose', label: 'Loose' }, { key: 'damaged', label: 'Damaged' }];

export const today = (): string => new Date().toISOString().slice(0, 10);
// Case does not matter on the way in; the stored value is the list's own spelling. Anything else gets the fallback.
const pick = <T extends string>(v: unknown, list: { key: T }[], fallback: T | ''): T | '' => {
  const s = String(v ?? '').trim().toLowerCase().replace(/-/g, ' ');
  return list.find((x) => x.key.toLowerCase() === s)?.key ?? fallback;
};
export const labelOf = (list: { key: string; label: string }[], key: string): string => list.find((x) => x.key === key)?.label ?? '';

// Tags are free words. Stored as a list, written to CSV as "a; b; c".
export function parseTags(v: unknown): string[] {
  const raw = Array.isArray(v) ? v : String(v ?? '').split(/[;,]/);
  return [...new Set(raw.map((t) => String(t).trim()).filter(Boolean))];
}

export function newId(): string {
  const bytes = new Uint8Array(5);
  globalThis.crypto.getRandomValues(bytes);
  return 'c' + Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
}

export function makeCar(fields: Partial<Record<keyof Car, unknown>> = {}): Car {
  const status = STATUSES.includes(fields.status as Status) ? (fields.status as Status) : 'none';
  const qty = Number.parseInt(String(fields.quantity ?? ''), 10);
  return {
    id: String(fields.id || newId()),
    name: String(fields.name ?? '').trim(),
    series: String(fields.series ?? '').trim(),
    year: fields.year === '' || fields.year == null ? '' : String(fields.year).trim(),
    toyNumber: String(fields.toyNumber ?? '').trim().toUpperCase(),
    barcode: String(fields.barcode ?? '').replace(/\D/g, ''),
    colour: String(fields.colour ?? '').trim(),
    treasureHunt: TH_FLAGS.includes(fields.treasureHunt as TreasureHunt) ? (fields.treasureHunt as TreasureHunt) : 'none',
    status,
    quantity: Number.isFinite(qty) && qty >= 0 ? qty : status === 'owned' ? 1 : 0,
    notes: String(fields.notes ?? '').trim(),
    make: String(fields.make ?? '').trim(),
    model: String(fields.model ?? '').trim(),
    modelYear: String(fields.modelYear ?? '').trim(),
    line: pick(fields.line, LINES, 'Hot Wheels') as Line,
    vehicleType: pick(fields.vehicleType, VEHICLE_TYPES, 'car') as VehicleType,
    condition: pick(fields.condition, CONDITIONS, '') as Condition | '',
    dateAcquired: String(fields.dateAcquired ?? '').trim(),
    price: String(fields.price ?? '').trim(),
    tags: parseTags(fields.tags),
    dateAdded: String(fields.dateAdded ?? '').trim() || today(),
  };
}

export const isOwned = (c: Car): boolean => c.status === 'owned' && c.quantity > 0;
export const duplicates = (cars: Car[]): Car[] => cars.filter((c) => isOwned(c) && c.quantity > 1);

export interface SeriesRow {
  series: string;
  total: number;
  owned: number;
  missing: Car[];
  cars: Car[];
}

export const seriesName = (c: Car): string => c.series || 'No Series';

export function groupBySeries(cars: Car[]): SeriesRow[] {
  const map = new Map<string, SeriesRow>();
  for (const c of cars) {
    const key = seriesName(c);
    if (!map.has(key)) map.set(key, { series: key, total: 0, owned: 0, missing: [], cars: [] });
    const row = map.get(key)!;
    row.total += 1;
    row.cars.push(c);
    if (isOwned(c)) row.owned += 1;
    else row.missing.push(c);
  }
  return [...map.values()].sort((a, b) => a.series.localeCompare(b.series));
}

export function summary(cars: Car[]) {
  return {
    total: cars.length,
    owned: cars.filter(isOwned).length,
    wishlist: cars.filter((c) => c.status === 'wishlist').length,
    duplicates: duplicates(cars).length,
    th: cars.filter((c) => c.treasureHunt === 'th').length,
    sth: cars.filter((c) => c.treasureHunt === 'sth').length,
    thFound: cars.filter((c) => c.treasureHunt !== 'none' && isOwned(c)).length,
  };
}

export type Filter = 'all' | 'have' | 'wishlist' | 'duplicates' | 'th' | 'sth' | 'missing';
export const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'have', label: 'Have' },
  { key: 'wishlist', label: 'Wishlist' },
  { key: 'duplicates', label: 'Duplicates' },
  { key: 'th', label: 'TH' },
  { key: 'sth', label: 'STH' },
  { key: 'missing', label: 'Missing' },
];

export function applyFilter(cars: Car[], filter: Filter): Car[] {
  switch (filter) {
    case 'have': return cars.filter(isOwned);
    case 'wishlist': return cars.filter((c) => c.status === 'wishlist');
    case 'duplicates': return duplicates(cars);
    case 'th': return cars.filter((c) => c.treasureHunt === 'th');
    case 'sth': return cars.filter((c) => c.treasureHunt === 'sth');
    case 'missing': return cars.filter((c) => !isOwned(c));
    default: return cars;
  }
}

export function searchCars(cars: Car[], query: string): Car[] {
  const q = query.trim().toLowerCase();
  if (!q) return cars;
  return cars.filter((c) => [c.name, c.series, c.toyNumber, c.colour, c.barcode, c.year, c.make, c.model, c.modelYear, c.tags.join(' ')].join(' ').toLowerCase().includes(q));
}

// The shop-trip answer. Colour is never the only signal: every verdict has an icon and words.
export function shopVerdict(car: Car | null | undefined): Verdict {
  if (!car) return { tone: 'none', icon: '?', label: 'Not Sure', text: 'Not sure. Search by hand instead.' };
  if (isOwned(car)) return { tone: 'red', icon: '\u2716', label: `Already Owned x${car.quantity}`, text: 'Do not buy a duplicate.' };
  if (car.status === 'wishlist') return { tone: 'amber', icon: '\u2605', label: 'On Wishlist', text: 'Worth buying.' };
  return { tone: 'green', icon: '\u2714', label: 'Not Owned', text: 'Safe to buy.' };
}

export function markOwned(car: Car, add = 1): Car {
  return { ...car, status: 'owned', quantity: (isOwned(car) ? car.quantity : 0) + add };
}

// Plain text for the shopping list, ready to share before a store trip.
export function shoppingListText(cars: Car[]): string {
  const wish = cars.filter((c) => c.status === 'wishlist');
  const lines: string[] = ['Pocket Fleet Shopping List', ''];
  if (wish.length) {
    lines.push('Wishlist');
    for (const c of wish) lines.push(`- ${c.name}${c.toyNumber ? ' (' + c.toyNumber + ')' : ''}${c.series ? ', ' + c.series : ''}`);
    lines.push('');
  }
  const rows = groupBySeries(cars).filter((r) => r.missing.some((m) => m.status !== 'wishlist'));
  if (rows.length) {
    lines.push('Still Needed By Series');
    for (const r of rows) {
      const m = r.missing.filter((x) => x.status !== 'wishlist');
      lines.push(`${r.series} (${r.owned} of ${r.total})`);
      for (const c of m) lines.push(`- ${c.name}${c.toyNumber ? ' (' + c.toyNumber + ')' : ''}`);
    }
  }
  if (lines.length === 2) lines.push('Nothing needed right now.');
  return lines.join('\n').trimEnd() + '\n';
}

export function statsByYear(cars: Car[]): { year: string; count: number }[] {
  const m = new Map<string, number>();
  for (const c of cars.filter(isOwned)) m.set(c.year || 'Unknown', (m.get(c.year || 'Unknown') ?? 0) + 1);
  return [...m.entries()].map(([year, count]) => ({ year, count })).sort((a, b) => a.year.localeCompare(b.year));
}

export const mostDuplicated = (cars: Car[], n = 5): Car[] => duplicates(cars).sort((a, b) => b.quantity - a.quantity).slice(0, n);
