import { barcodeKey, editDistance, matchCode, matchText } from '../src/lib/matcher';
import { labelPayload } from '../src/lib/label';
import { makeCar } from '../src/lib/library';
import { STARTER_CARS } from '../src/data/starterCars';

const cars = STARTER_CARS;

describe('matchCode', () => {
  it('matches our own label exactly', () => {
    const r = matchCode(labelPayload('sample-03'), cars);
    expect(r).toMatchObject({ outcome: 'match', via: 'label' });
    expect(r.car!.name).toBe('Deora II');
  });
  it('does not trust a tampered label', () => {
    const r = matchCode(labelPayload('sample-03').replace('03', '04'), cars);
    expect(r.outcome).toBe('not-sure');
    expect(r.reason).toMatch(/damaged or altered/);
  });
  it('says so when a valid label has no car in this library', () => {
    expect(matchCode(labelPayload('zzz'), cars).reason).toMatch(/no car in this library/);
  });
  it('matches a unique package barcode, also as EAN-13 with a leading zero', () => {
    expect(matchCode('099990100005', cars).car!.name).toBe('Twin Mill');
    expect(matchCode('0099990100005', cars).car!.name).toBe('Twin Mill');
  });
  it('a shared barcode is not-sure with every candidate', () => {
    const shared = [makeCar({ name: 'A', barcode: '012345678905' }), makeCar({ name: 'B', barcode: '012345678905' })];
    const r = matchCode('012345678905', shared);
    expect(r).toMatchObject({ outcome: 'not-sure', car: null });
    expect(r.candidates).toHaveLength(2);
  });
  it('unknown barcode and junk are not-sure, never a silent guess', () => {
    expect(matchCode('012345678905', cars)).toMatchObject({ outcome: 'not-sure', car: null });
    expect(matchCode('hello', cars)).toMatchObject({ outcome: 'not-sure', car: null });
    expect(matchCode('', cars).outcome).toBe('not-sure');
  });
});

describe('matchText', () => {
  it('matches an exact toy number, any case and spacing', () => {
    expect(matchText('hct05', cars).car!.name).toBe('Twin Mill');
    expect(matchText(' HCT-05 ', cars).car!.name).toBe('Twin Mill');
  });
  it('one character off is only a suggestion', () => {
    const r = matchText('HCT06', cars);
    expect(r.outcome).toBe('not-sure');
    expect(r.candidates.map((c) => c.name)).toContain('Twin Mill');
  });
  it('a name gives suggestions, never an automatic pick', () => {
    const r = matchText('camaro', cars);
    expect(r.outcome).toBe('not-sure');
    expect(r.candidates[0].name).toBe("'67 Camaro");
  });
  it('empty and unknown input', () => {
    expect(matchText('  ', cars).reason).toMatch(/Type a toy number/);
    expect(matchText('zzzzz', cars).reason).toMatch(/Nothing here matches/);
  });
  it('caps suggestions at five', () => {
    const many = Array.from({ length: 9 }, (_, i) => makeCar({ name: 'Mustang ' + i }));
    expect(matchText('mustang', many).candidates).toHaveLength(5);
  });
});

describe('helpers', () => {
  it('editDistance', () => {
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('abc', 'abd')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
  });
  it('barcodeKey keeps the last 12 digits', () => expect(barcodeKey('0-12345-67890-5 x')).toBe('012345678905'));
});
