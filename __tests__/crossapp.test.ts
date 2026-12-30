// Cross-app check: files made by the web version of Pocket Fleet must open here, and what this app
// writes back must be identical. The fixtures were produced by the web app's own export code.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromCsv, toCsv } from '../src/lib/csv';
import { fromBackup, isBackup, toBackup } from '../src/lib/backup';
import { applyCsvMemberships, collectionCars, membershipsByCar } from '../src/lib/collections';

const read = (name: string) => readFileSync(join(__dirname, 'fixtures', name), 'utf8');
const csv = read('web-export.csv');
const json = read('web-backup.json');

describe('files from the web app', () => {
  it('imports the web CSV: every field, tags, and the manual collection names', () => {
    const { cars, skipped, memberships } = fromCsv(csv);
    expect(skipped).toEqual([]);
    expect(cars).toHaveLength(4);
    expect(cars[0]).toMatchObject({ id: 'wa1', name: 'Silver Corolla', series: 'Mainline, 2024', year: '2024', toyNumber: 'HCT05', colour: 'Silver', make: 'Toyota', model: 'Corolla', modelYear: '1989', line: 'Hot Wheels', vehicleType: 'car', condition: 'loose', dateAcquired: '2026-02-03', price: '3.50', quantity: 2, notes: 'He said "nice"', dateAdded: '2026-02-04' });
    expect(cars[0].tags).toEqual(['jdm', 'daily driver']);
    expect(cars[1]).toMatchObject({ line: 'Matchbox', status: 'wishlist' });
    expect(cars[2]).toMatchObject({ vehicleType: 'truck', condition: 'carded', treasureHunt: 'sth' });
    expect([...memberships.entries()]).toEqual([['wa1', ['Garage']], ['wa3', ['Garage']]]);
    const cols = applyCsvMemberships([], memberships);
    expect(cols).toHaveLength(1);
    expect(cols[0]).toMatchObject({ name: 'Garage', kind: 'manual', carIds: ['wa1', 'wa3'] });
  });

  it('writes the same CSV back, byte for byte', () => {
    const { cars, memberships } = fromCsv(csv);
    expect(toCsv(cars, membershipsByCar(applyCsvMemberships([], memberships)))).toBe(csv);
  });

  it('imports the web JSON backup: cars, manual members, rules, match mode, dismissed suggestions', () => {
    expect(isBackup(json)).toBe(true);
    const b = fromBackup(json);
    expect(b.cars.map((c) => c.id)).toEqual(['wa1', 'wa2', 'wa3', 'wa4']);
    expect(b.dismissed).toEqual(['colour:silver']);
    expect(b.collections[0]).toMatchObject({ id: 'colw1', kind: 'manual', carIds: ['wa1', 'wa3'], match: 'all', rules: [] });
    expect(b.collections[1]).toMatchObject({ id: 'colw2', kind: 'auto', match: 'any', carIds: [] });
    expect(b.collections[1].rules).toEqual([{ field: 'make', op: 'is', value: 'Ford', value2: '' }, { field: 'modelYear', op: 'between', value: '1980', value2: '1989' }]);
    // "any" matching: both Fords, and the 1989 Corolla through the year range.
    expect(collectionCars(b.collections[1], b.cars).map((c) => c.id).sort()).toEqual(['wa1', 'wa2', 'wa3']);
  });

  it('writes the same JSON back (apart from the export time)', () => {
    const b = fromBackup(json);
    const again = JSON.parse(toBackup(b.cars, b.collections, b.dismissed, new Date('2026-12-30T12:00:00.000Z')));
    expect(again).toEqual(JSON.parse(json));
    expect(Object.keys(again)).toEqual(['format', 'version', 'exportedAt', 'cars', 'collections', 'dismissedSuggestions']);
  });

  it('refuses a file that is not a backup', () => {
    expect(() => fromBackup('{"format":"other"}')).toThrow(/not a Pocket Fleet backup/);
    expect(() => fromBackup('nope')).toThrow(/not a Pocket Fleet backup/);
    expect(isBackup(csv)).toBe(false);
  });
});
