import type { Car } from './lib/types';
import type { LabelBy } from './lib/label';
import type { Rule } from './lib/collections';

export type Tab = 'scan' | 'library' | 'collections' | 'wishlist' | 'more';
export type Route =
  | { name: 'detail'; id: string }
  | { name: 'add'; initial?: Partial<Car>; editId?: string }
  | { name: 'labels'; by?: LabelBy; value?: string }
  | { name: 'collection'; id: string }
  | { name: 'collectionForm'; editId?: string; preset?: { name: string; rules: Rule[] } }
  | { name: 'stats' }
  | { name: 'backup' }
  | { name: 'about' };

export interface Nav {
  go: (r: Route) => void;
  back: () => void;
  tab: (t: Tab) => void;
}
