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

describe('csv with the extra fields', () => {
  it('round trips every new field and tags', () => {
    const car = makeCar({ id: 'x1', name: 'Corolla', colour: 'Silver', make: 'Toyota', model: 'Corolla', modelYear: 1989, line: 'Matchbox', vehicleType: 'car', condition: 'loose', dateAcquired: '2026-02-03', price: '3.50', tags: ['jdm', 'daily, driver'], dateAdded: '2026-02-04' });
    const back = fromCsv(toCsv([car])).cars[0];
    expect(back).toMatchObject({ make: 'Toyota', model: 'Corolla', modelYear: '1989', line: 'Matchbox', vehicleType: 'car', condition: 'loose', dateAcquired: '2026-02-03', price: '3.50', dateAdded: '2026-02-04' });
    expect(back.tags).toEqual(['jdm', 'daily', 'driver']);
  });
  it('the collections column round trips the manual collection names', () => {
    const car = makeCar({ id: 'x1', name: 'Corolla' });
    const csv = toCsv([car], new Map([['x1', ['Japanese Cars', 'Silver; odd']]]));
    expect(csv.split('\r\n')[0].endsWith(',dateAdded,collections')).toBe(true);
    expect([...fromCsv(csv).memberships.entries()]).toEqual([['x1', ['Japanese Cars', 'Silver', 'odd']]]);
  });
  it('line, type and condition ignore case on the way in', () => {
    expect(makeCar({ name: 'x', line: 'MATCHBOX', vehicleType: 'Truck', condition: 'LOOSE' })).toMatchObject({ line: 'Matchbox', vehicleType: 'truck', condition: 'loose' });
  });
  it('an old CSV without the new columns still imports, with empty new fields', () => {
    const old = 'id,name,series,year,toyNumber,barcode,colour,treasureHunt,status,quantity,notes\r\nc1,Twin Mill,S,2024,HCT05,,Orange,none,owned,2,hi\r\n';
    const car = fromCsv(old).cars[0];
    expect(car).toMatchObject({ id: 'c1', name: 'Twin Mill', quantity: 2, make: '', model: '', modelYear: '', line: 'Hot Wheels', vehicleType: 'car', condition: '', tags: [] });
  });
  it('unknown line, type and condition fall back to the defaults; free text is kept as typed (same as the web app)', () => {
    const car = makeCar({ name: 'x', line: 'nope', vehicleType: 'boat', condition: 'mint', dateAcquired: 'yesterday', price: 'abc', modelYear: '19x89' });
    expect(car).toMatchObject({ line: 'Hot Wheels', vehicleType: 'car', condition: '', dateAcquired: 'yesterday', price: 'abc', modelYear: '19x89' });
  });
});
