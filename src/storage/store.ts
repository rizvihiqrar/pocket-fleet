// Local storage only: everything stays on the phone (or in the browser). No account, no server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Car } from '../lib/types';
import { makeCar } from '../lib/library';

const CARS_KEY = 'hwk.cars.v1';
const PHOTO_PREFIX = 'hwk.photo.';
const PREFS_KEY = 'hwk.prefs.v1';

export interface Prefs { lastSeries: string; lastYear: string }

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
  try { return { lastSeries: '', lastYear: '', ...(raw ? JSON.parse(raw) : {}) }; } catch { return { lastSeries: '', lastYear: '' }; }
}
export const savePrefs = (p: Prefs): Promise<void> => AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p));
