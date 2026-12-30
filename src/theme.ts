import { Platform, useColorScheme } from 'react-native';
import type { Tone } from './lib/types';

export interface Theme {
  dark: boolean;
  bg: string; card: string; line: string; text: string; sub: string; accent: string; onAccent: string;
  tone: Record<Tone, string>;
  toneBg: Record<Tone, string>;
}

const dark: Theme = {
  dark: true,
  bg: '#0e1013', card: '#15181d', line: '#232832', text: '#f1f3f5', sub: '#a9b1bd', accent: '#d97757', onAccent: '#0e1013',
  tone: { green: '#4cc38a', red: '#ee7167', amber: '#e8b04a', none: '#a9b1bd' },
  toneBg: { green: '#12261e', red: '#2a1716', amber: '#2a2113', none: '#15181d' },
};
const light: Theme = {
  dark: false,
  bg: '#f6f4f1', card: '#ffffff', line: '#ddd8d1', text: '#1a1c20', sub: '#555c69', accent: '#A94D2B', onAccent: '#ffffff',
  tone: { green: '#18704a', red: '#a8221b', amber: '#7d5200', none: '#555c69' },
  toneBg: { green: '#e6f4ec', red: '#fbe9e7', amber: '#fbf0d9', none: '#ffffff' },
};

export const useTheme = (): Theme => (useColorScheme() === 'light' ? light : dark);
export const themes = { dark, light };

export const FONT = Platform.select({ web: 'Roboto, system-ui, -apple-system, "Segoe UI", sans-serif', default: undefined });
export const MIN_TARGET = 44;
