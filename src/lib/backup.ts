// The complete backup, shared with the web app (see its docs/data-format.md): cars, collections
// (manual members and automatic rules, match mode) and dismissed suggestions. The CSV carries cars and
// each car's manual collection names; rules travel only in this JSON file.
import { makeCar } from './library';
import { makeCollection, type Collection } from './collections';
import type { Car } from './types';

export const BACKUP_FORMAT = 'garage-shelf-backup';

export function toBackup(cars: Car[], collections: Collection[], dismissed: string[] = [], now = new Date()): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: now.toISOString(), cars, collections, dismissedSuggestions: dismissed }, null, 2);
}

export function isBackup(text: string): boolean {
  try { return JSON.parse(text)?.format === BACKUP_FORMAT; } catch { return false; }
}

export function fromBackup(text: string): { cars: Car[]; collections: Collection[]; dismissed: string[] } {
  let data: any;
  try { data = JSON.parse(text); } catch { throw new Error('This file is not a Pocket Fleet backup.'); }
  if (data?.format !== BACKUP_FORMAT) throw new Error('This file is not a Pocket Fleet backup.');
  return {
    cars: (Array.isArray(data.cars) ? data.cars : []).filter((c: any) => c && String(c.name ?? '').trim()).map((c: any) => makeCar(c)),
    collections: (Array.isArray(data.collections) ? data.collections : []).map((c: any) => makeCollection(c)).filter((c: Collection) => c.name),
    dismissed: Array.isArray(data.dismissedSuggestions) ? data.dismissedSuggestions.map(String) : [],
  };
}
