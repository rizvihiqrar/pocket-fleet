import type { Car } from './lib/types';
import type { LabelBy } from './lib/label';

export type Tab = 'scan' | 'library' | 'wishlist' | 'more';
export type Route =
  | { name: 'detail'; id: string }
  | { name: 'add'; initial?: Partial<Car>; editId?: string }
  | { name: 'labels'; by?: LabelBy; value?: string }
  | { name: 'stats' }
  | { name: 'backup' }
  | { name: 'about' };

export interface Nav {
  go: (r: Route) => void;
  back: () => void;
  tab: (t: Tab) => void;
}
