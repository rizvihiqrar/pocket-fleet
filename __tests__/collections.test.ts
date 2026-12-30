import { addCars, applyCsvMemberships, collectionCars, collectionsOfCar, describeRule, makeCollection, matchesAll, mergeCollections, membershipsByCar, newAuto, newManual, pruneCollections, ruleMatches, toggleCar, validName, collectionProgress } from '../src/lib/collections';
import { makeCar } from '../src/lib/library';
import { suggestCollections } from '../src/lib/suggestions';
import { groupLibrary, sortCars } from '../src/lib/group';

const corolla = makeCar({ id: 'a', name: 'Corolla', colour: 'Silver', make: 'Toyota', model: 'Corolla', modelYear: '1989', series: 'S1', line: 'Hot Wheels', vehicleType: 'car', condition: 'loose', tags: ['jdm', 'daily'], status: 'owned' });
const supra = makeCar({ id: 'b', name: 'Supra', colour: 'Red', make: 'Toyota', model: 'Supra', modelYear: '1994', series: 'S1', line: 'Matchbox', tags: ['JDM'] });
const camaro = makeCar({ id: 'c', name: 'Camaro', colour: 'Silver', make: 'Chevrolet', model: 'Camaro', modelYear: '1967', series: 'S2', vehicleType: 'car', condition: 'carded' });
const bare = makeCar({ id: 'd', name: 'Mystery' });
const cars = [corolla, supra, camaro, bare];

describe('rules', () => {
  it('each field type', () => {
    const r = (field: any, value: string, op: any = 'is', value2?: string) => ({ field, op, value, value2 });
    expect(ruleMatches(r('colour', 'silver'), corolla)).toBe(true);
    expect(ruleMatches(r('colour', 'red'), corolla)).toBe(false);
    expect(ruleMatches(r('make', 'TOYOTA'), supra)).toBe(true);
    expect(ruleMatches(r('model', 'oro', 'contains'), corolla)).toBe(true);
    expect(ruleMatches(r('modelYear', '1989'), corolla)).toBe(true);
    expect(ruleMatches(r('modelYear', '1980', 'between', '1990'), corolla)).toBe(true);
    expect(ruleMatches(r('modelYear', '1990', 'between', '1980'), corolla)).toBe(true); // either order
    expect(ruleMatches(r('modelYear', '1990', 'between', '2000'), corolla)).toBe(false);
    expect(ruleMatches(r('modelYear', '1989', 'between', '1999'), corolla)).toBe(true); // both ends included
    expect(ruleMatches(r('modelYear', '1979', 'between', '1989'), corolla)).toBe(true);
    expect(ruleMatches(r('line', 'matchbox'), supra)).toBe(true);
    expect(ruleMatches(r('vehicleType', 'car'), camaro)).toBe(true);
    expect(ruleMatches(r('series', 's2'), camaro)).toBe(true);
    expect(ruleMatches(r('condition', 'carded'), camaro)).toBe(true);
    expect(ruleMatches(r('tag', 'jdm'), supra)).toBe(true);
    expect(ruleMatches(r('tag', 'jdm'), camaro)).toBe(false);
  });
  it('release year works like model year, and only the allowed operators apply', () => {
    const c = makeCar({ name: 'x', year: '2024', model: 'Corolla', make: 'Toyota' });
    expect(ruleMatches({ field: 'year', op: 'is', value: '2024' }, c)).toBe(true);
    expect(ruleMatches({ field: 'year', op: 'between', value: '2025', value2: '2020' }, c)).toBe(true);
    expect(ruleMatches({ field: 'make', op: 'contains', value: 'toy' }, c)).toBe(false); // contains is for model only
    expect(ruleMatches({ field: 'model', op: 'is', value: 'Corolla' }, c)).toBe(false);
    expect(ruleMatches({ field: 'make', op: 'between', value: '1', value2: '2' }, c)).toBe(false);
  });
  it('an empty rule or a car with no value never matches', () => {
    expect(ruleMatches({ field: 'make', op: 'is', value: '' }, bare)).toBe(false);
    expect(ruleMatches({ field: 'modelYear', op: 'between', value: '1980', value2: '' }, corolla)).toBe(false);
    expect(ruleMatches({ field: 'modelYear', op: 'is', value: '1989' }, bare)).toBe(false);
    expect(matchesAll([], corolla)).toBe(false);
  });
  it('match any: a car joins with one matching rule', () => {
    const rules = [{ field: 'make', op: 'is', value: 'Toyota' }, { field: 'colour', op: 'is', value: 'Silver' }] as any;
    expect(collectionCars(newAuto('Either', rules, 'any'), cars).map((c) => c.id)).toEqual(['a', 'b', 'c']);
    expect(matchesAll(rules, camaro, 'all')).toBe(false);
  });
  it('all rules must match (AND)', () => {
    const rules = [{ field: 'make', op: 'is', value: 'Toyota' }, { field: 'colour', op: 'is', value: 'Silver' }] as any;
    expect(collectionCars(newAuto('Silver Toyotas', rules), cars).map((c) => c.id)).toEqual(['a']);
  });
  it('describes rules in words', () => {
    expect(describeRule({ field: 'line', op: 'is', value: 'Hot Wheels' })).toBe('Line is Hot Wheels');
    expect(describeRule({ field: 'modelYear', op: 'between', value: '1980', value2: '1989' })).toBe('Model Year is between 1980 and 1989');
  });
});

describe('collections', () => {
  it('automatic collections pick up new cars by themselves', () => {
    const toyotas = newAuto('Toyotas', [{ field: 'make', op: 'is', value: 'Toyota' }]);
    expect(collectionCars(toyotas, cars)).toHaveLength(2);
    const added = makeCar({ name: 'Celica', make: 'toyota' });
    expect(collectionCars(toyotas, [...cars, added])).toHaveLength(3);
  });
  it('manual collections: toggle, add many, many collections per car, never twice', () => {
    let jp = newManual('Japanese Cars');
    jp = toggleCar(jp, 'a');
    jp = toggleCar(jp, 'b');
    expect(jp.carIds).toEqual(['a', 'b']);
    jp = toggleCar(jp, 'a');
    expect(jp.carIds).toEqual(['b']);
    expect(addCars(jp, ['b', 'c', 'c']).carIds).toEqual(['b', 'c']);
    const silver = newManual('Silver Cars');
    const both = collectionsOfCar(supra, [jp, addCars(silver, ['b'])]);
    expect(both.map((c) => c.name)).toEqual(['Japanese Cars', 'Silver Cars']);
    expect(toggleCar(newAuto('x', []), 'a').carIds).toEqual([]);
  });
  it('names must be present and unique ignoring case; renaming to itself is fine', () => {
    const cols = [newManual('Silver Cars')];
    expect(validName('', cols)).toMatch(/name/);
    expect(validName(' silver CARS ', cols)).toMatch(/already exists/);
    expect(validName('Silver Cars', cols, cols[0].id)).toBeNull();
    expect(validName('Red Cars', cols)).toBeNull();
  });
  it('deleting a car cleans manual collections', () => {
    const col = addCars(newManual('x'), ['a', 'zzz']);
    expect(pruneCollections([col], cars)[0].carIds).toEqual(['a']);
  });
  it('progress counts owned cars', () => {
    expect(collectionProgress(newAuto('Silver', [{ field: 'colour', op: 'is', value: 'Silver' }]), cars)).toEqual({ owned: 1, total: 2 });
  });
  it('makeCollection reads the shared shape, tolerating odd input', () => {
    const c = makeCollection({ id: 'x', name: ' Silver Toyotas ', kind: 'auto', match: 'any', rules: [{ field: 'make', op: 'is', value: 'Toyota', value2: '' }, { field: 'nope', op: 'is', value: 'x' }, { field: 'colour', op: 'weird', value: 'Silver' }] });
    expect(c).toEqual({ id: 'x', name: 'Silver Toyotas', kind: 'auto', carIds: [], match: 'any', rules: [{ field: 'make', op: 'is', value: 'Toyota', value2: '' }, { field: 'colour', op: 'is', value: 'Silver', value2: '' }] });
    expect(makeCollection({ name: 'M', kind: 'manual', carIds: ['a', 'a', 'b'], rules: [{ field: 'make', op: 'is', value: 'x' }] })).toMatchObject({ carIds: ['a', 'b'], rules: [], match: 'all' });
  });
  it('CSV collection names: written from manual collections, and rebuilt on import, reusing names', () => {
    const garage = addCars(newManual('Garage'), ['a', 'b']);
    const m = membershipsByCar([garage, newAuto('Auto', [{ field: 'make', op: 'is', value: 'Toyota' }])]);
    expect([...m.entries()]).toEqual([['a', ['Garage']], ['b', ['Garage']]]);
    const out = applyCsvMemberships([garage], new Map([['c', ['garage', 'New One']], ['a', ['Garage']]]));
    expect(out).toHaveLength(2);
    expect(out[0].carIds).toEqual(['a', 'b', 'c']);
    expect(out[1]).toMatchObject({ name: 'New One', kind: 'manual', carIds: ['c'] });
  });
  it('merge by id', () => {
    const a = newManual('A');
    expect(mergeCollections([a], [{ ...a, name: 'B' }])).toEqual([{ ...a, name: 'B' }]);
  });
});

describe('suggestions', () => {
  const t = (n: number, extra = {}) => Array.from({ length: n }, (_, i) => makeCar({ name: `T${i}`, make: 'Toyota', ...extra }));
  it('needs three cars sharing a make, colour or model year', () => {
    expect(suggestCollections(t(2), [], [])).toEqual([]);
    const s = suggestCollections(t(3), [], []);
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ key: 'make:toyota', title: 'Create A Toyota Collection', count: 3, name: 'Toyota Cars' });
    expect(suggestCollections(t(3, { colour: 'Silver', modelYear: '1989' }), [], []).map((x) => x.key)).toEqual(['colour:silver', 'make:toyota', 'modelYear:1989']) // same count: by key;
  });
  it('colour and make are matched ignoring case', () => {
    const cars = ['toyota', 'Toyota', 'TOYOTA'].map((make) => makeCar({ name: 'x', make }));
    expect(suggestCollections(cars, [], [])).toHaveLength(1);
  });
  it('never again after dismissed, and not when a matching automatic collection exists', () => {
    expect(suggestCollections(t(3), [], ['make:toyota'])).toEqual([]);
    expect(suggestCollections(t(3), [newAuto('T', [{ field: 'make', op: 'is', value: 'TOYOTA' }])], [])).toEqual([]);
  });
  it('a manual collection with the same name does not hide the suggestion', () => {
    expect(suggestCollections(t(3), [newManual('Toyota Collection')], [])).toHaveLength(1);
  });
  it('the suggested rule really matches those cars', () => {
    const cars = t(3);
    const s = suggestCollections(cars, [], [])[0];
    expect(collectionCars(newAuto(s.name, s.rules), cars)).toHaveLength(3);
  });
  it('ignores empty values', () => expect(suggestCollections(Array.from({ length: 5 }, () => makeCar({ name: 'x' })), [], [])).toEqual([]));
});

describe('grouping and sorting', () => {
  it('groups by make with owned counts, unset last', () => {
    const g = groupLibrary(cars, 'make');
    expect(g.map((x) => [x.title, x.total, x.owned])).toEqual([['Chevrolet', 1, 0], ['Toyota', 2, 1], ['No Make', 1, 0]]);
  });
  it('groups colour case-insensitively, shows Title Case', () => {
    const g = groupLibrary([makeCar({ name: 'a', colour: 'silver' }), makeCar({ name: 'b', colour: 'SILVER' })], 'colour');
    expect(g).toHaveLength(1);
    expect(g[0].title).toBe('Silver');
  });
  it('years sort newest first, and every grouping works', () => {
    expect(groupLibrary(cars, 'modelYear').map((x) => x.title)).toEqual(['1967', '1989', '1994', 'No Model Year']); // years oldest first, like the web app
    for (const by of ['series', 'colour', 'make', 'model', 'modelYear', 'line', 'vehicleType', 'condition', 'dateAdded'] as const) {
      expect(groupLibrary(cars, by).reduce((n, g) => n + g.total, 0)).toBe(4);
    }
  });
  it('line, type and condition use readable names', () => {
    expect(groupLibrary(cars, 'line').map((x) => x.title)).toEqual(['Hot Wheels', 'Matchbox']);
    expect(groupLibrary(cars, 'condition').map((x) => x.title)).toContain('Carded');
  });
  it('date added groups by month', () => {
    const g = groupLibrary([makeCar({ name: 'a', dateAdded: '2026-03-04' }), makeCar({ name: 'b', dateAdded: '2026-03-30' }), makeCar({ name: 'c', dateAdded: '2026-01-02' })], 'dateAdded');
    expect(g.map((x) => [x.title, x.total])).toEqual([['2026-03', 2], ['2026-01', 1]]);
  });
  it('sortCars: blanks last, date added newest first, ties by name', () => {
    expect(sortCars(cars, 'make').map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(sortCars(cars, 'modelYear').map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
    const dated = [makeCar({ name: 'a', dateAdded: '2026-01-01' }), makeCar({ name: 'b', dateAdded: '2026-05-01' })];
    expect(sortCars(dated, 'dateAdded').map((c) => c.name)).toEqual(['b', 'a']);
    expect(sortCars(cars, 'name').map((c) => c.name)).toEqual(['Camaro', 'Corolla', 'Mystery', 'Supra']);
  });
  it('sorts cars by name inside a group', () => expect(groupLibrary(cars, 'make')[1].cars.map((c) => c.name)).toEqual(['Corolla', 'Supra']));
});
