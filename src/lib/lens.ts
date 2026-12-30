// "Paste A Lens Answer": there is no Google Lens connection. The person copies the title Lens shows
// (for example "silver 1989 Toyota Corolla") and this deterministic parser fills the fields. It only
// suggests; the person confirms or edits, and nothing is saved by the parser.
import type { VehicleType } from './types';

export const KNOWN_MAKES = [
  'Acura', 'Alfa Romeo', 'AMC', 'Aston Martin', 'Audi', 'Austin', 'Bentley', 'BMW', 'Bugatti', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler',
  'Citroen', 'Datsun', 'DeLorean', 'Dodge', 'Ferrari', 'Fiat', 'Ford', 'GMC', 'Honda', 'Hummer', 'Hyundai', 'Infiniti', 'Isuzu', 'Jaguar',
  'Jeep', 'Kia', 'Koenigsegg', 'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Lotus', 'Maserati', 'Mazda', 'McLaren', 'Mercedes-Benz',
  'Mercury', 'MG', 'Mini', 'Mitsubishi', 'Nissan', 'Oldsmobile', 'Opel', 'Pagani', 'Peugeot', 'Plymouth', 'Pontiac', 'Porsche', 'Ram',
  'Renault', 'Rolls-Royce', 'Saab', 'Saturn', 'Scion', 'Shelby', 'Skoda', 'Studebaker', 'Subaru', 'Suzuki', 'Tesla', 'Toyota', 'Triumph',
  'Volkswagen', 'Volvo',
];
const ALIASES: Record<string, string> = { chevy: 'Chevrolet', vw: 'Volkswagen', merc: 'Mercedes-Benz', mercedes: 'Mercedes-Benz', benz: 'Mercedes-Benz', 'mercedes benz': 'Mercedes-Benz', landrover: 'Land Rover', alfa: 'Alfa Romeo', 'rolls royce': 'Rolls-Royce', 'de lorean': 'DeLorean', 'delorean': 'DeLorean' };

export const KNOWN_COLOURS = [
  'Silver', 'Black', 'White', 'Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Purple', 'Pink', 'Brown', 'Grey', 'Gold', 'Beige', 'Tan',
  'Maroon', 'Teal', 'Turquoise', 'Bronze', 'Cream', 'Navy', 'Lime', 'Burgundy', 'Copper',
];
const FILLER = new Set(['hot', 'wheels', 'matchbox', 'diecast', 'die-cast', 'die', 'cast', 'toy', 'toys', 'car', 'cars', 'model', 'scale', '1:64', '1/64', 'by', 'mattel', 'the', 'a', 'an', 'and', '-', '|', 'with', 'in']);

export interface LensGuess {
  /** The first colour named. */
  colour: string;
  /** Every colour named, in order; the first one wins. */
  colours: string[];
  modelYear: string;
  make: string;
  model: string;
  line: '' | 'Hot Wheels' | 'Matchbox';
  vehicleType: '' | VehicleType;
  /** True when at least one of colour, year or make was found. */
  found: boolean;
}

const cap = (t: string): string => {
  if (/\d/.test(t) || (t.includes('-') && t.length <= 6) ) return t.toUpperCase();
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
};

export function parseLensText(input: string, now = new Date().getFullYear()): LensGuess {
  const text = String(input ?? '').replace(/[“”"]/g, ' ').replace(/[,()]/g, ' ').replace(/\s+/g, ' ').trim();
  const lower = text.toLowerCase();
  const guess: LensGuess = { colour: '', colours: [], modelYear: '', make: '', model: '', line: '', vehicleType: '', found: false };
  if (!text) return guess;

  if (/\bhot ?wheels\b/.test(lower)) guess.line = 'Hot Wheels';
  else if (/\bmatchbox\b/.test(lower)) guess.line = 'Matchbox';
  if (/\b(truck|pickup|pick-up)\b/.test(lower)) guess.vehicleType = 'truck';
  else if (/\bvan\b/.test(lower)) guess.vehicleType = 'van';
  else if (/\b(motorcycle|motorbike|bike)\b/.test(lower)) guess.vehicleType = 'bike';
  else guess.vehicleType = 'car';

  // Longest make first so "Alfa Romeo" wins over "Alfa" and "Mercedes-Benz" over "Mercedes".
  const makeNames: [string, string][] = [...KNOWN_MAKES.map((m) => [m.toLowerCase(), m] as [string, string]), ...Object.entries(ALIASES)];
  makeNames.sort((a, b) => b[0].length - a[0].length);
  let rest = ` ${lower} `;
  for (const [key, label] of makeNames) {
    const re = new RegExp(`(^|[^a-z0-9])${key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(?![a-z0-9])`);
    if (re.test(rest)) { guess.make = label; rest = rest.replace(re, '$1 '); break; }
  }

  // Year: the first whole number from 1950 up to this year.
  for (const m of rest.matchAll(/(^|[^0-9:.-])((?:19|20)\d\d)(?![0-9:.-])/g)) {
    const y = Number(m[2]);
    if (y >= 1950 && y <= now) { guess.modelYear = m[2]; rest = rest.replace(m[0], `${m[1]} `); break; }
  }

  const tokens = rest.split(' ').filter(Boolean);
  const colours: string[] = [];
  const modelTokens: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const col = KNOWN_COLOURS.find((c) => c.toLowerCase() === (t === 'gray' ? 'grey' : t));
    if (col) { if (!colours.includes(col)) colours.push(col); }
    else if (FILLER.has(t)) continue;
    else modelTokens.push(t);
  }
  guess.colours = colours;
  guess.colour = colours[0] ?? '';
  guess.model = modelTokens.filter((t) => /[a-z0-9]/.test(t)).map(cap).join(' ');
  guess.found = !!(guess.colour || guess.modelYear || guess.make);
  return guess;
}

export function describeGuess(g: LensGuess): string {
  const parts = [g.colour && `Colour ${g.colour}`, g.modelYear && `Year ${g.modelYear}`, g.make && `Make ${g.make}`, g.model && `Model ${g.model}`].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Nothing recognised';
}

// The note shown when more than one colour was named.
export function colourNote(g: LensGuess): string {
  return g.colours.length > 1 ? `Two colours were named (${g.colours.join(' and ')}). The first is used; change it if needed.` : '';
}
