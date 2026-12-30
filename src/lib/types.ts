export type Status = 'owned' | 'wishlist' | 'none';
export type TreasureHunt = 'none' | 'th' | 'sth';
export type Line = 'Hot Wheels' | 'Matchbox' | 'Other';
export type VehicleType = 'car' | 'truck' | 'van' | 'bike' | 'other';
export type Condition = 'carded' | 'opened' | 'loose' | 'damaged';

export interface Car {
  id: string;
  name: string;
  series: string;
  /** Release year of the die-cast (the year of the series). */
  year: string;
  toyNumber: string;
  barcode: string;
  colour: string;
  treasureHunt: TreasureHunt;
  status: Status;
  quantity: number;
  notes: string;
  /** The real car this die-cast copies: Toyota, Corolla, 1989. */
  make: string;
  model: string;
  modelYear: string;
  line: Line;
  vehicleType: VehicleType;
  condition: Condition | '';
  /** YYYY-MM-DD or blank. */
  dateAcquired: string;
  /** Plain number as text, empty when unknown. */
  price: string;
  tags: string[];
  /** YYYY-MM-DD the car was added to the library. */
  dateAdded: string;
}

export type Tone = 'green' | 'red' | 'amber' | 'none';

export interface Verdict {
  tone: Tone;
  icon: string;
  label: string;
  text: string;
}
