// Smart suggestions: after 3 or more cars share a make, colour or model year, offer an automatic
// collection. A dismissed suggestion is remembered and never offered again.
import type { Car } from './types';
import { type Collection, type Rule, ruleMatches } from './collections';

export const SUGGESTION_MIN = 3;

export interface Suggestion {
  key: string; // e.g. make:toyota
  title: string; // Create A Toyota Collection
  count: number;
  name: string;
  rules: Rule[];
}

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function suggestCollections(cars: Car[], collections: Collection[], dismissed: string[]): Suggestion[] {
  const out: Suggestion[] = [];
  const dismissedSet = new Set(dismissed);
  const covered = (rule: Rule) => collections.some((c) => c.kind === 'auto' && c.rules.length === 1 && c.rules[0].field === rule.field && c.rules[0].op === 'is' && c.rules[0].value.toLowerCase() === rule.value.toLowerCase());

  const shown = (field: string, v: string) => (field === 'colour' ? titleCase(v) : v);
  const tally = (field: 'make' | 'colour' | 'modelYear', read: (c: Car) => string) => {
    const counts = new Map<string, { label: string; n: number }>();
    for (const c of cars) {
      const v = read(c).trim();
      if (!v) continue;
      const k = v.toLowerCase();
      counts.set(k, { label: counts.get(k)?.label ?? v, n: (counts.get(k)?.n ?? 0) + 1 });
    }
    for (const [k, { label, n }] of counts) {
      if (n < SUGGESTION_MIN) continue;
      const rule: Rule = { field, op: 'is', value: label, value2: '' };
      const key = `${field}:${k}`;
      if (dismissedSet.has(key) || covered(rule)) continue;
      out.push({ key, title: `Create A ${shown(field, label)} Collection`, count: n, name: `${shown(field, label)} Cars`, rules: [rule] });
    }
  };
  tally('make', (c) => c.make);
  tally('colour', (c) => c.colour);
  tally('modelYear', (c) => c.modelYear);
  // Biggest first, then by key, the same order as the web app.
  return out.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}
