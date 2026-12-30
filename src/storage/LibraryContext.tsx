import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Car } from '../lib/types';
import { loadCars, saveCars, setPhoto, removePhoto, loadPrefs, savePrefs, type Prefs } from './store';
import { STARTER_CARS } from '../data/starterCars';
import { mergeImport } from '../lib/csv';

interface Ctx {
  ready: boolean;
  cars: Car[];
  prefs: Prefs;
  upsert: (car: Car, photo?: string | null) => Promise<void>;
  remove: (id: string) => Promise<void>;
  replaceAll: (cars: Car[]) => Promise<void>;
  importCars: (cars: Car[]) => Promise<void>;
  addSamples: () => Promise<number>;
  rememberPrefs: (p: Partial<Prefs>) => void;
  photoVersion: number;
}

const LibraryContext = createContext<Ctx | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [cars, setCars] = useState<Car[]>([]);
  const [prefs, setPrefs] = useState<Prefs>({ lastSeries: '', lastYear: '' });
  const [ready, setReady] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);
  const carsRef = useRef<Car[]>([]);

  useEffect(() => {
    (async () => {
      const [c, p] = await Promise.all([loadCars(), loadPrefs()]);
      carsRef.current = c;
      setCars(c);
      setPrefs(p);
      setReady(true);
    })();
  }, []);

  const commit = useCallback(async (next: Car[]) => {
    carsRef.current = next;
    setCars(next);
    await saveCars(next);
  }, []);

  const upsert = useCallback(async (car: Car, photo?: string | null) => {
    const list = carsRef.current;
    const i = list.findIndex((c) => c.id === car.id);
    await commit(i >= 0 ? list.map((c) => (c.id === car.id ? car : c)) : [...list, car]);
    if (photo) { await setPhoto(car.id, photo); setPhotoVersion((v) => v + 1); }
  }, [commit]);

  const remove = useCallback(async (id: string) => {
    await commit(carsRef.current.filter((c) => c.id !== id));
    await removePhoto(id);
    setPhotoVersion((v) => v + 1);
  }, [commit]);

  const value = useMemo<Ctx>(() => ({
    ready, cars, prefs, photoVersion, upsert, remove,
    replaceAll: commit,
    importCars: async (incoming) => commit(mergeImport(carsRef.current, incoming)),
    addSamples: async () => {
      const have = new Set(carsRef.current.map((c) => c.id));
      const add = STARTER_CARS.filter((c) => !have.has(c.id));
      await commit([...carsRef.current, ...add]);
      return add.length;
    },
    rememberPrefs: (p) => setPrefs((old) => { const n = { ...old, ...p }; savePrefs(n); return n; }),
  }), [ready, cars, prefs, photoVersion, upsert, remove, commit]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): Ctx {
  const v = useContext(LibraryContext);
  if (!v) throw new Error('useLibrary must be used inside LibraryProvider');
  return v;
}
