import { labelPayload, parseLabel, selectLabelCars, labelSheetHtml } from '../src/lib/label';
import { makeCar } from '../src/lib/library';

describe('qr label ids', () => {
  it('is stable: same id gives the same payload, and it parses back', () => {
    expect(labelPayload('c0a1b2')).toBe(labelPayload('c0a1b2'));
    expect(labelPayload('c0a1b2').startsWith('hwk:c0a1b2.')).toBe(true);
    expect(parseLabel(labelPayload('c0a1b2'))).toEqual({ ok: true, id: 'c0a1b2' });
  });
  it('known value never changes (compatible with the web version)', () => {
    expect(labelPayload('sample-01')).toMatch(/^hwk:sample-01\.[0-9a-z]{2}$/);
    expect(labelPayload('abc')).toBe('hwk:abc.' + labelPayload('abc').slice(-2));
  });
  it('rejects a tampered id, a tampered check, a missing check and other codes', () => {
    const p = labelPayload('c0a1b2');
    expect(parseLabel(p.replace('c0a1b2', 'c0a1b3'))).toEqual({ ok: false, reason: 'bad-check' });
    expect(parseLabel(p.slice(0, -1) + (p.endsWith('z') ? 'y' : 'z'))).toEqual({ ok: false, reason: 'bad-check' });
    expect(parseLabel('hwk:c0a1b2')).toEqual({ ok: false, reason: 'bad-check' });
    expect(parseLabel('hwk:.ab')).toEqual({ ok: false, reason: 'bad-check' });
    expect(parseLabel('012345678905')).toEqual({ ok: false, reason: 'not-a-label' });
    expect(parseLabel(undefined)).toEqual({ ok: false, reason: 'not-a-label' });
  });
  it('tolerates surrounding whitespace', () => expect(parseLabel('  ' + labelPayload('q1') + '\n').ok).toBe(true));
});

describe('label sheet', () => {
  const cars = [makeCar({ id: 'a', name: 'A <b>', series: 'S1' }), makeCar({ id: 'b', name: 'B', series: 'S1' }), makeCar({ id: 'c', name: 'C', series: 'S2' })];
  it('selects by car, series or all', () => {
    expect(selectLabelCars(cars, 'car', 'b')).toHaveLength(1);
    expect(selectLabelCars(cars, 'series', 'S1')).toHaveLength(2);
    expect(selectLabelCars(cars, 'all')).toHaveLength(3);
  });
  it('escapes names and prints one label per car', () => {
    const html = labelSheetHtml(cars, (p) => `<svg data-p="${p}"/>`);
    expect(html).toContain('A &lt;b&gt;');
    expect(html.match(/class="l"/g)).toHaveLength(3);
    expect(html).toContain(labelPayload('a'));
  });
});
