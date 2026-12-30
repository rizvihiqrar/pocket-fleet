// Group and sort the whole library. Completion rings stay for series; other groupings show counts.
import type { Car } from './types';
import { CONDITIONS, LINES, VEHICLE_TYPES, isOwned, labelOf } from './library';

export type GroupBy = 'series' | 'colour' | 'make' | 'model' | 'modelYear' | 'line' | 'vehicleType' | 'condition' | 'dateAdded';

export const GROUPS: { key: GroupBy; label: string }[] = [
  { key: 'series', label: 'Series' },
  { key: 'colour', label: 'Colour' },
  { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model' },
  { key: 'modelYear', label: 'Model Year' },
  { key: 'line', label: 'Line' },
  { key: 'vehicleType', label: 'Vehicle Type' },
  { key: 'condition', label: 'Condition' },
  { key: 'dateAdded', label: 'Date Added' },
];

export interface Group { key: string; title: string; total: number; owned: number; cars: Car[] }

const UNSET: Record<GroupBy, string> = {
  series: 'No Series', colour: 'No Colour', make: 'No Make', model: 'No Model', modelYear: 'No Model Year',
  line: 'No Line', vehicleType: 'No Vehicle Type', condition: 'No Condition', dateAdded: 'No Date',
};

export function groupTitle(by: GroupBy, car: Car): string {
  switch (by) {
    case 'series': return car.series.trim();
    case 'colour': return car.colour.trim();
    case 'make': return car.make.trim();
    case 'model': return car.model.trim();
    case 'modelYear': return car.modelYear;
    case 'line': return labelOf(LINES, car.line);
    case 'vehicleType': return labelOf(VEHICLE_TYPES, car.vehicleType);
    case 'condition': return labelOf(CONDITIONS, car.condition);
    case 'dateAdded': return car.dateAdded.slice(0, 7); // by month
  }
}

export function groupLibrary(cars: Car[], by: GroupBy, sortBy: SortBy = 'name'): Group[] {
  const map = new Map<string, Group>();
  for (const c of cars) {
    const raw = groupTitle(by, c);
    const title = raw ? (by === 'colour' ? raw.replace(/\b\w/g, (m) => m.toUpperCase()) : raw) : UNSET[by];
    const key = title.toLowerCase();
    if (!map.has(key)) map.set(key, { key, title, total: 0, owned: 0, cars: [] });
    const g = map.get(key)!;
    g.total += 1;
    if (isOwned(c)) g.owned += 1;
    g.cars.push(c);
  }
  const unsetTitles = new Set(Object.values(UNSET).map((x) => x.toLowerCase()));
  const newestFirst = by === 'dateAdded'; // only dates run newest first; years run oldest first, like the web app
  return [...map.values()]
    .map((g) => ({ ...g, cars: sortCars(g.cars, sortBy) }))
    .sort((a, b) => {
      const au = unsetTitles.has(a.key);
      const bu = unsetTitles.has(b.key);
      if (au !== bu) return au ? 1 : -1; // "No Make" and friends go last
      return newestFirst ? b.title.localeCompare(a.title, undefined, { numeric: true }) : a.title.localeCompare(b.title, undefined, { numeric: true });
    });
}

export type SortBy = 'name' | 'series' | 'colour' | 'make' | 'model' | 'modelYear' | 'year' | 'line' | 'vehicleType' | 'condition' | 'dateAdded';
export const SORTS: { key: SortBy; label: string }[] = [
  { key: 'name', label: 'Name' }, { key: 'series', label: 'Series' }, { key: 'colour', label: 'Colour' }, { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model' }, { key: 'modelYear', label: 'Model Year' }, { key: 'year', label: 'Release Year' },
  { key: 'line', label: 'Line' }, { key: 'vehicleType', label: 'Vehicle Type' }, { key: 'condition', label: 'Condition' }, { key: 'dateAdded', label: 'Date Added' },
];

// Blanks go last. Date added runs newest first. Ties fall back to name.
export function sortCars(cars: Car[], by: SortBy = 'name'): Car[] {
  return [...cars].sort((a, b) => {
    const av = String(a[by] ?? '');
    const bv = String(b[by] ?? '');
    if (by === 'dateAdded') return bv.localeCompare(av) || a.name.localeCompare(b.name);
    if (!av !== !bv) return av ? -1 : 1;
    return av.localeCompare(bv, undefined, { numeric: true }) || a.name.localeCompare(b.name);
  });
}
