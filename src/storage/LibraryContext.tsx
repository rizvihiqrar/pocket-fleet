import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Car } from '../lib/types';
import { loadCars, saveCars, setPhoto, removePhoto, loadPrefs, savePrefs, loadCollections, saveCollections, DEFAULT_PREFS, type Prefs } from './store';
import { pruneCollections, mergeCollections, applyCsvMemberships, type Collection } from '../lib/collections';
import { STARTER_CARS } from '../data/starterCars';
import { mergeImport } from '../lib/csv';

interface Ctx {
  ready: boolean;
  cars: Car[];
  prefs: Prefs;
  collections: Collection[];
  saveCollection: (c: Collection) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  /** Merge by id, imported wins, nothing is deleted. Used for the JSON backup. */
  importBackup: (cars: Car[], collections: Collection[], dismissed: string[]) => Promise<void>;
  /** CSV import: cars plus the manual collection names in the collections column. */
  importCsv: (cars: Car[], memberships: Map<string, string[]>) => Promise<void>;
  dismissSuggestion: (key: string) => void;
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
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [photoVersion, setPhotoVersion] = useState(0);
  const [collections, setCollections] = useState<Collection[]>([]);
  const carsRef = useRef<Car[]>([]);
  const colsRef = useRef<Collection[]>([]);

  useEffect(() => {
    (async () => {
      const [c, p, cols] = await Promise.all([loadCars(), loadPrefs(), loadCollections()]);
      carsRef.current = c;
      colsRef.current = cols;
      setCollections(cols);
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

  const commitCols = useCallback(async (next: Collection[]) => {
    colsRef.current = next;
    setCollections(next);
    await saveCollections(next);
  }, []);

  const remove = useCallback(async (id: string) => {
    const left = carsRef.current.filter((c) => c.id !== id);
    await commit(left);
    await commitCols(pruneCollections(colsRef.current, left));
    await removePhoto(id);
    setPhotoVersion((v) => v + 1);
  }, [commit, commitCols]);

  const value = useMemo<Ctx>(() => ({
    ready, cars, prefs, photoVersion, upsert, remove, collections,
    saveCollection: async (c) => { const l = colsRef.current; await commitCols(l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? c : x)) : [...l, c]); },
    deleteCollection: async (id) => commitCols(colsRef.current.filter((c) => c.id !== id)),
    importBackup: async (incoming, cols, dismissed) => {
      await commit(mergeImport(carsRef.current, incoming));
      await commitCols(mergeCollections(colsRef.current, cols));
      setPrefs((old) => { const n = { ...old, dismissed: [...new Set([...old.dismissed, ...dismissed])] }; savePrefs(n); return n; });
    },
    importCsv: async (incoming, memberships) => {
      await commit(mergeImport(carsRef.current, incoming));
      if (memberships.size) await commitCols(applyCsvMemberships(colsRef.current, memberships));
    },
    dismissSuggestion: (key) => setPrefs((old) => { const n = { ...old, dismissed: [...new Set([...old.dismissed, key])] }; savePrefs(n); return n; }),
    replaceAll: commit,
    importCars: async (incoming) => commit(mergeImport(carsRef.current, incoming)),
    addSamples: async () => {
      const have = new Set(carsRef.current.map((c) => c.id));
      const add = STARTER_CARS.filter((c) => !have.has(c.id));
      await commit([...carsRef.current, ...add]);
      return add.length;
    },
    rememberPrefs: (p) => setPrefs((old) => { const n = { ...old, ...p }; savePrefs(n); return n; }),
  }), [ready, cars, prefs, photoVersion, collections, upsert, remove, commit, commitCols]);

  // Screens read saved defaults when they open, so wait until storage has loaded.
  return <LibraryContext.Provider value={value}>{ready ? children : null}</LibraryContext.Provider>;
}

export function useLibrary(): Ctx {
  const v = useContext(LibraryContext);
  if (!v) throw new Error('useLibrary must be used inside LibraryProvider');
  return v;
}
