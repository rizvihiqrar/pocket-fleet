// Collections: manual (you tick cars) and automatic (rules; matching cars join by themselves).
import type { Car } from './types';
import { CONDITIONS, LINES, VEHICLE_TYPES, isOwned, labelOf, newId } from './library';

export type RuleField = 'colour' | 'make' | 'model' | 'modelYear' | 'year' | 'line' | 'vehicleType' | 'series' | 'condition' | 'tag';
export type RuleOp = 'is' | 'contains' | 'between';

export interface Rule {
  field: RuleField;
  op: RuleOp;
  value: string;
  /** Upper end for 'between' (years). Always a string, blank when unused. */
  value2?: string;
}

export interface Collection {
  id: string;
  name: string;
  kind: 'manual' | 'auto';
  carIds: string[]; // manual only
  rules: Rule[]; // auto only
  /** Automatic only: every rule must match (all) or any one rule (any). */
  match: 'all' | 'any';
}

export const RULE_FIELDS: { key: RuleField; label: string; ops: RuleOp[] }[] = [
  { key: 'colour', label: 'Colour', ops: ['is'] },
  { key: 'make', label: 'Make', ops: ['is'] },
  { key: 'model', label: 'Model', ops: ['contains'] },
  { key: 'modelYear', label: 'Model Year', ops: ['is', 'between'] },
  { key: 'year', label: 'Release Year', ops: ['is', 'between'] },
  { key: 'line', label: 'Line', ops: ['is'] },
  { key: 'vehicleType', label: 'Vehicle Type', ops: ['is'] },
  { key: 'series', label: 'Series', ops: ['is'] },
  { key: 'condition', label: 'Condition', ops: ['is'] },
  { key: 'tag', label: 'Tag', ops: ['is'] },
];

const norm = (s: string) => s.trim().toLowerCase();

export function ruleMatches(rule: Rule, car: Car): boolean {
  const f = RULE_FIELDS.find((x) => x.key === rule.field);
  if (!f || !f.ops.includes(rule.op)) return false;
  if (rule.field === 'tag') return car.tags.some((t) => norm(t) === norm(rule.value)) && norm(rule.value) !== '';
  const have = String(car[rule.field as keyof Car] ?? '');
  if (rule.op === 'contains') return norm(rule.value) !== '' && norm(have).includes(norm(rule.value));
  if (rule.op === 'between') {
    const n = Number.parseInt(have, 10);
    const lo = Number.parseInt(rule.value, 10);
    const hi = Number.parseInt(rule.value2 ?? '', 10);
    if (![n, lo, hi].every(Number.isFinite)) return false;
    return n >= Math.min(lo, hi) && n <= Math.max(lo, hi);
  }
  return norm(rule.value) !== '' && norm(have) === norm(rule.value);
}

export const matchesAll = (rules: Rule[], car: Car, mode: 'all' | 'any' = 'all'): boolean =>
  rules.length > 0 && (mode === 'any' ? rules.some((r) => ruleMatches(r, car)) : rules.every((r) => ruleMatches(r, car)));

export function describeRule(r: Rule): string {
  const f = RULE_FIELDS.find((x) => x.key === r.field)!.label;
  const show = (v: string) => (r.field === 'line' ? labelOf(LINES, v) : r.field === 'vehicleType' ? labelOf(VEHICLE_TYPES, v) : r.field === 'condition' ? labelOf(CONDITIONS, v) : v) || v;
  if (r.op === 'between') return `${f} is between ${r.value} and ${r.value2 ?? ''}`;
  return `${f} ${r.op} ${show(r.value)}`;
}

export function collectionCars(c: Collection, cars: Car[]): Car[] {
  if (c.kind === 'manual') {
    const ids = new Set(c.carIds);
    return cars.filter((x) => ids.has(x.id));
  }
  return cars.filter((x) => matchesAll(c.rules, x, c.match));
}

export const collectionsOfCar = (car: Car, collections: Collection[]): Collection[] => collections.filter((c) => collectionCars(c, [car]).length > 0);

export function collectionProgress(c: Collection, cars: Car[]): { owned: number; total: number } {
  const list = collectionCars(c, cars);
  return { owned: list.filter(isOwned).length, total: list.length };
}

export const newManual = (name: string): Collection => ({ id: 'col' + newId(), name: name.trim(), kind: 'manual', carIds: [], rules: [], match: 'all' });
export const newAuto = (name: string, rules: Rule[], match: 'all' | 'any' = 'all'): Collection => ({ id: 'col' + newId(), name: name.trim(), kind: 'auto', carIds: [], rules: rules.map(cleanRule), match });

const cleanRule = (r: Partial<Rule> & Pick<Rule, 'field' | 'op'>): Rule => ({ field: r.field, op: r.op, value: String(r.value ?? ''), value2: String(r.value2 ?? '') });

// Reads a stored or imported collection, tolerating missing and odd values.
export function makeCollection(f: Record<string, unknown> = {}): Collection {
  const kind = f.kind === 'auto' ? 'auto' : 'manual';
  const fields = new Set(RULE_FIELDS.map((x) => x.key as string));
  const rules = Array.isArray(f.rules) ? (f.rules as Record<string, unknown>[]).filter((r) => r && fields.has(String(r.field))).map((r) => cleanRule({ field: r.field as RuleField, op: (['is', 'contains', 'between'].includes(String(r.op)) ? r.op : 'is') as RuleOp, value: r.value as string, value2: r.value2 as string })) : [];
  return {
    id: String(f.id || 'col' + newId()),
    name: String(f.name ?? '').trim(),
    kind,
    carIds: kind === 'manual' && Array.isArray(f.carIds) ? [...new Set((f.carIds as unknown[]).map(String))] : [],
    rules: kind === 'auto' ? rules : [],
    match: f.match === 'any' ? 'any' : 'all',
  };
}

export const toggleCar = (c: Collection, carId: string): Collection =>
  c.kind !== 'manual' ? c : { ...c, carIds: c.carIds.includes(carId) ? c.carIds.filter((x) => x !== carId) : [...c.carIds, carId] };

export const addCars = (c: Collection, ids: string[]): Collection =>
  c.kind !== 'manual' ? c : { ...c, carIds: [...new Set([...c.carIds, ...ids])] };

// Names must be unique ignoring case so two collections are never confused.
export function validName(name: string, collections: Collection[], exceptId?: string): string | null {
  const n = name.trim();
  if (!n) return 'Give the collection a name.';
  if (collections.some((c) => c.id !== exceptId && norm(c.name) === norm(n))) return 'A collection with that name already exists.';
  return null;
}

// Drops ids of cars that no longer exist, so deleting a car cleans every manual collection.
export const pruneCollections = (cols: Collection[], cars: Car[]): Collection[] => {
  const ids = new Set(cars.map((c) => c.id));
  return cols.map((c) => (c.kind === 'manual' && c.carIds.some((i) => !ids.has(i)) ? { ...c, carIds: c.carIds.filter((i) => ids.has(i)) } : c));
};

export function mergeCollections(existing: Collection[], imported: Collection[]): Collection[] {
  const m = new Map(existing.map((c) => [c.id, c]));
  for (const c of imported) m.set(c.id, c);
  return [...m.values()];
}

// Names of the manual collections each car is in, for the CSV collections column.
export function membershipsByCar(collections: Collection[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const c of collections) if (c.kind === 'manual') for (const id of c.carIds) out.set(id, [...(out.get(id) ?? []), c.name]);
  return out;
}

// Turns the CSV collections column into manual collections, reusing ones with the same name (case ignored).
export function applyCsvMemberships(collections: Collection[], memberships: Map<string, string[]>): Collection[] {
  const out = collections.map((c) => ({ ...c, carIds: [...c.carIds] }));
  for (const [carId, names] of memberships) {
    for (const name of names) {
      let col = out.find((c) => c.kind === 'manual' && norm(c.name) === norm(name));
      if (!col) { col = { ...newManual(name) }; out.push(col); }
      if (!col.carIds.includes(carId)) col.carIds.push(carId);
    }
  }
  return out;
}
