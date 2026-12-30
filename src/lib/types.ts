export type Status = 'owned' | 'wishlist' | 'none';
export type TreasureHunt = 'none' | 'th' | 'sth';

export interface Car {
  id: string;
  name: string;
  series: string;
  year: string;
  toyNumber: string;
  barcode: string;
  colour: string;
  treasureHunt: TreasureHunt;
  status: Status;
  quantity: number;
  notes: string;
}

export type Tone = 'green' | 'red' | 'amber' | 'none';

export interface Verdict {
  tone: Tone;
  icon: string;
  label: string;
  text: string;
}
