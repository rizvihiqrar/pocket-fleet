// Local storage only: everything stays on the phone (or in the browser). No account, no server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Car } from '../lib/types';
import { makeCar } from '../lib/library';
import { makeCollection, type Collection } from '../lib/collections';

const CARS_KEY = 'hwk.cars.v1';
const PHOTO_PREFIX = 'hwk.photo.';
const PREFS_KEY = 'hwk.prefs.v1';

export interface Prefs { lastSeries: string; lastYear: string; lastLine: string; lastCondition: string; dismissed: string[] }
export const DEFAULT_PREFS: Prefs = { lastSeries: '', lastYear: '', lastLine: 'Hot Wheels', lastCondition: '', dismissed: [] };
const COLLECTIONS_KEY = 'hwk.collections.v1';

export async function loadCars(): Promise<Car[]> {
  const raw = await AsyncStorage.getItem(CARS_KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map((c) => makeCar(c)) : [];
  } catch {
    return [];
  }
}

export const saveCars = (cars: Car[]): Promise<void> => AsyncStorage.setItem(CARS_KEY, JSON.stringify(cars));

export const getPhoto = (id: string): Promise<string | null> => AsyncStorage.getItem(PHOTO_PREFIX + id);
export const setPhoto = (id: string, dataUri: string): Promise<void> => AsyncStorage.setItem(PHOTO_PREFIX + id, dataUri);
export const removePhoto = (id: string): Promise<void> => AsyncStorage.removeItem(PHOTO_PREFIX + id);

export async function loadPrefs(): Promise<Prefs> {
  const raw = await AsyncStorage.getItem(PREFS_KEY);
  try { return { ...DEFAULT_PREFS, ...(raw ? JSON.parse(raw) : {}) }; } catch { return { ...DEFAULT_PREFS }; }
}
export const savePrefs = (p: Prefs): Promise<void> => AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p));

export async function loadCollections(): Promise<Collection[]> {
  const raw = await AsyncStorage.getItem(COLLECTIONS_KEY);
  try {
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.map((c) => makeCollection(c)).filter((c) => c.name) : [];
  } catch {
    return [];
  }
}
export const saveCollections = (c: Collection[]): Promise<void> => AsyncStorage.setItem(COLLECTIONS_KEY, JSON.stringify(c));
