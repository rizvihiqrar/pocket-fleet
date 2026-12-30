import { applyFilter, duplicates, groupBySeries, isOwned, makeCar, markOwned, searchCars, shopVerdict, shoppingListText, summary, statsByYear, mostDuplicated } from '../src/lib/library';
import { STARTER_CARS } from '../src/data/starterCars';

const owned = (name: string, series: string, quantity = 1, extra = {}) => makeCar({ name, series, status: 'owned', quantity, ...extra });

describe('makeCar', () => {
  it('cleans fields and defaults quantity from status', () => {
    const c = makeCar({ name: '  Twin Mill ', toyNumber: 'hct05', barcode: '0-99990 10', status: 'owned' });
    expect(c.name).toBe('Twin Mill');
    expect(c.toyNumber).toBe('HCT05');
    expect(c.barcode).toBe('09999010');
    expect(c.quantity).toBe(1);
    expect(makeCar({ name: 'x' }).quantity).toBe(0);
  });
  it('rejects unknown status and treasure hunt values', () => {
    const c = makeCar({ name: 'x', status: 'bogus', treasureHunt: 'zzz' });
    expect(c.status).toBe('none');
    expect(c.treasureHunt).toBe('none');
  });
  it('makes unique ids', () => {
    expect(new Set(Array.from({ length: 200 }, () => makeCar({ name: 'x' }).id)).size).toBe(200);
  });
});

describe('owned, duplicates and missing', () => {
  const cars = [owned('A', 'S1', 2), owned('B', 'S1'), makeCar({ name: 'C', series: 'S1', status: 'wishlist' }), makeCar({ name: 'D', series: 'S2' })];
  it('a car with status owned but quantity 0 is not owned', () => {
    expect(isOwned({ ...cars[0], quantity: 0 })).toBe(false);
  });
  it('finds duplicates', () => expect(duplicates(cars).map((c) => c.name)).toEqual(['A']));
  it('groups by series with completion counts', () => {
    const rows = groupBySeries(cars);
    expect(rows.map((r) => [r.series, r.owned, r.total])).toEqual([['S1', 2, 3], ['S2', 0, 1]]);
    expect(rows[0].missing.map((c) => c.name)).toEqual(['C']);
  });
  it('puts a car with no series under No Series', () => expect(groupBySeries([makeCar({ name: 'z' })])[0].series).toBe('No Series'));
  it('summarises', () => expect(summary(cars)).toMatchObject({ total: 4, owned: 2, wishlist: 1, duplicates: 1 }));
  it('counts treasure hunts found only when owned', () => {
    const t = [owned('T', 'S', 1, { treasureHunt: 'th' }), makeCar({ name: 'U', treasureHunt: 'sth' })];
    expect(summary(t)).toMatchObject({ th: 1, sth: 1, thFound: 1 });
  });
  it('filters', () => {
    expect(applyFilter(cars, 'have')).toHaveLength(2);
    expect(applyFilter(cars, 'missing')).toHaveLength(2);
    expect(applyFilter(cars, 'wishlist')).toHaveLength(1);
    expect(applyFilter(cars, 'duplicates')).toHaveLength(1);
    expect(applyFilter(cars, 'all')).toHaveLength(4);
  });
  it('searches by name, toy number and series', () => {
    expect(searchCars(STARTER_CARS, 'twin')).toHaveLength(1);
    expect(searchCars(STARTER_CARS, 'hct05')).toHaveLength(1);
    expect(searchCars(STARTER_CARS, 'series d').length).toBe(5);
    expect(searchCars(STARTER_CARS, '')).toHaveLength(20);
  });
  it('year stats and most duplicated', () => {
    expect(statsByYear(cars)).toEqual([{ year: 'Unknown', count: 2 }]);
    expect(mostDuplicated(cars)[0].name).toBe('A');
  });
});

describe('shopVerdict', () => {
  it('green, red, amber and not sure each carry words and an icon', () => {
    expect(shopVerdict(makeCar({ name: 'x' }))).toMatchObject({ tone: 'green', label: 'Not Owned' });
    expect(shopVerdict(owned('x', 's', 2))).toMatchObject({ tone: 'red', label: 'Already Owned x2' });
    expect(shopVerdict(makeCar({ name: 'x', status: 'wishlist' }))).toMatchObject({ tone: 'amber', label: 'On Wishlist' });
    const none = shopVerdict(null);
    expect(none.label).toBe('Not Sure');
    for (const v of [none, shopVerdict(owned('x', 's'))]) expect(v.icon.length).toBeGreaterThan(0);
  });
  it('markOwned adds one and flips a wishlist car to owned', () => {
    const w = makeCar({ name: 'x', status: 'wishlist' });
    expect(markOwned(w)).toMatchObject({ status: 'owned', quantity: 1 });
    expect(markOwned(markOwned(w)).quantity).toBe(2);
  });
});

describe('shoppingListText', () => {
  it('lists the wishlist and what is still needed by series', () => {
    const cars = [owned('A', 'S1'), makeCar({ name: 'B', series: 'S1', toyNumber: 'x1' }), makeCar({ name: 'W', series: 'S1', status: 'wishlist' })];
    const t = shoppingListText(cars);
    expect(t).toContain('Wishlist\n- W, S1');
    expect(t).toContain('S1 (1 of 3)');
    expect(t).toContain('- B (X1)');
  });
  it('says so when nothing is needed', () => expect(shoppingListText([owned('A', 'S')])).toContain('Nothing needed right now.'));
});

describe('starter catalogue', () => {
  it('is about 20 real names, flagged as samples', () => {
    expect(STARTER_CARS).toHaveLength(20);
    expect(STARTER_CARS.every((c) => c.notes.startsWith('Sample entry'))).toBe(true);
    expect(new Set(STARTER_CARS.map((c) => c.id)).size).toBe(20);
  });
});
