// Per-car QR labels. The code holds a stable library id plus a short check, so a damaged or
// altered code is rejected instead of matching the wrong car. Same format as the web version.
import type { Car } from './types';

const PREFIX = 'hwk:';

export function checkChars(id: string): string {
  let h = 5381;
  for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36).slice(-2).padStart(2, '0');
}

export const labelPayload = (id: string): string => `${PREFIX}${id}.${checkChars(id)}`;

export type ParsedLabel = { ok: true; id: string } | { ok: false; reason: 'not-a-label' | 'bad-check' };

export function parseLabel(text: unknown): ParsedLabel {
  const t = String(text ?? '').trim();
  if (!t.startsWith(PREFIX)) return { ok: false, reason: 'not-a-label' };
  const body = t.slice(PREFIX.length);
  const dot = body.lastIndexOf('.');
  if (dot < 1) return { ok: false, reason: 'bad-check' };
  const id = body.slice(0, dot);
  if (body.slice(dot + 1) !== checkChars(id)) return { ok: false, reason: 'bad-check' };
  return { ok: true, id };
}

export type LabelBy = 'car' | 'series' | 'all';
export function selectLabelCars(cars: Car[], by: LabelBy, value = ''): Car[] {
  if (by === 'car') return cars.filter((c) => c.id === value);
  if (by === 'series') return cars.filter((c) => (c.series || 'No Series') === value);
  return [...cars];
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// HTML for expo-print (and the web print window): one small label per car.
// qrSvgFor returns the SVG markup for a payload.
export function labelSheetHtml(cars: Car[], qrSvgFor: (payload: string) => string): string {
  const cells = cars
    .map((c) => `<div class="l"><div class="q">${qrSvgFor(labelPayload(c.id))}</div><div class="t"><b>${esc(c.name)}</b><br>${esc(c.series || 'No Series')}<br><small>${esc(c.id)}</small></div></div>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Pocket Fleet Labels</title><style>
body{font-family:Roboto,Arial,sans-serif;margin:12px}
.g{display:flex;flex-wrap:wrap;gap:6px}
.l{width:2.4in;height:1in;border:1px dashed #999;padding:4px;display:flex;gap:6px;align-items:center;box-sizing:border-box;page-break-inside:avoid}
.q{width:0.8in;height:0.8in}.q svg{width:100%;height:100%}.t{font-size:9pt;line-height:1.2}
</style></head><body><div class="g">${cells}</div></body></html>`;
}
