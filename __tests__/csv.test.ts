import { COLUMNS, fromCsv, mergeImport, parseCsvRows, toCsv } from '../src/lib/csv';
import { makeCar } from '../src/lib/library';
import { STARTER_CARS } from '../src/data/starterCars';

describe('csv', () => {
  it('round trips every column, keeping ids', () => {
    const cars = [makeCar({ id: 'cabc', name: 'Twin "Mill", Red', series: 'S\n1', year: 2024, toyNumber: 'x1', status: 'owned', quantity: 3, treasureHunt: 'sth', notes: 'a,b' }), ...STARTER_CARS];
    const back = fromCsv(toCsv(cars));
    expect(back.cars).toEqual(cars.map((c) => makeCar(c)));
    expect(back.cars[0].id).toBe('cabc');
    expect(back.skipped).toEqual([]);
  });
  it('header is the column list with id first', () => {
    expect(toCsv([]).split('\r\n')[0]).toBe(COLUMNS.join(','));
    expect(COLUMNS[0]).toBe('id');
  });
  it('accepts a BOM, bare LF and blank lines', () => {
    expect(fromCsv('\uFEFFid,name\nc1,A\n\nc2,B\n').cars.map((c) => c.id)).toEqual(['c1', 'c2']);
  });
  it('reports rows with no name and rejects a file with no name column', () => {
    expect(fromCsv('id,name\nc1,\nc2,B\n')).toMatchObject({ skipped: [2] });
    expect(() => fromCsv('a,b\n1,2\n')).toThrow(/no name column/);
  });
  it('merges by id, imported rows win', () => {
    const merged = mergeImport([makeCar({ id: 'a', name: 'Old' }), makeCar({ id: 'b', name: 'Keep' })], [makeCar({ id: 'a', name: 'New' })]);
    expect(merged.find((c) => c.id === 'a')!.name).toBe('New');
    expect(merged).toHaveLength(2);
  });
  it('parses quoted newlines', () => expect(parseCsvRows('a,"b\nc"\n')).toEqual([['a', 'b\nc']]));
});
