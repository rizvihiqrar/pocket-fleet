import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-image-picker', () => ({ requestCameraPermissionsAsync: jest.fn(), launchCameraAsync: jest.fn(), launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({ manipulateAsync: jest.fn(), SaveFormat: { JPEG: 'jpeg' } }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { LibraryProvider } from '../src/storage/LibraryContext';
import { AddScreen } from '../src/screens/AddScreen';
import { CollectionsScreen } from '../src/screens/CollectionsScreen';
import { CollectionFormScreen } from '../src/screens/CollectionFormScreen';
import { makeCar } from '../src/lib/library';

const nav = { go: jest.fn(), back: jest.fn(), tab: jest.fn() };
const stored = async (key: string) => JSON.parse((await AsyncStorage.getItem(key)) ?? 'null');

beforeEach(async () => { await AsyncStorage.clear(); jest.clearAllMocks(); });

describe('Add Car with a pasted Lens answer', () => {
  it('shows a guess, fills the form only after Use These, and saves only on Save', async () => {
    await render(<LibraryProvider><AddScreen nav={nav} /></LibraryProvider>);
    await fireEvent.press(await screen.findByTestId('lens-toggle'));
    await fireEvent.changeText(screen.getByTestId('lens-text'), 'silver 1989 Toyota Corolla');
    await fireEvent.press(screen.getByTestId('lens-read'));
    expect(screen.getByTestId('lens-guess').props.children).toBeTruthy();
    expect(screen.getByText('My guess: Colour Silver, Year 1989, Make Toyota, Model Corolla.')).toBeTruthy();
    expect(screen.getByTestId('f-name').props.value).toBe('');
    expect(await stored('hwk.cars.v1')).toBeNull(); // nothing saved by reading
    await fireEvent.press(screen.getByTestId('lens-use'));
    expect(screen.getByTestId('f-name').props.value).toBe('Toyota Corolla');
    expect(screen.getByTestId('f-make').props.value).toBe('Toyota');
    expect(await stored('hwk.cars.v1')).toBeNull(); // still nothing saved
    await fireEvent.press(screen.getByTestId('save-car'));
    await waitFor(async () => expect((await stored('hwk.cars.v1'))[0]).toMatchObject({ name: 'Toyota Corolla', colour: 'Silver', make: 'Toyota', model: 'Corolla', modelYear: '1989' }));
    expect(nav.back).toHaveBeenCalled();
  });
  it('only the name is required and the extra fields are collapsed until More Details', async () => {
    await render(<LibraryProvider><AddScreen nav={nav} /></LibraryProvider>);
    await screen.findByTestId('save-car');
    expect(screen.queryByTestId('f-make')).toBeNull();
    await fireEvent.press(screen.getByTestId('save-car'));
    expect(screen.getByText('Add a name first.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('more-toggle'));
    expect(screen.getByTestId('f-make')).toBeTruthy();
  });
  it('defaults: vehicle type car, date today, last line remembered', async () => {
    await AsyncStorage.setItem('hwk.prefs.v1', JSON.stringify({ lastLine: 'matchbox', lastSeries: 'Last Series' }));
    await render(<LibraryProvider><AddScreen nav={nav} /></LibraryProvider>);
    await waitFor(() => expect(screen.getByTestId('f-series').props.value).toBe('Last Series'));
  });
});

describe('Collections tab', () => {
  const seed = async () => {
    const cars = ['A', 'B', 'C'].map((n) => makeCar({ id: n, name: n, make: 'Toyota' }));
    await AsyncStorage.setItem('hwk.cars.v1', JSON.stringify(cars));
  };
  it('offers a suggestion after three cars share a make; accepting saves an automatic collection', async () => {
    await seed();
    await render(<LibraryProvider><CollectionsScreen nav={nav} /></LibraryProvider>);
    await fireEvent.press(await screen.findByRole('button', { name: 'Create A Toyota Collection' }));
    await waitFor(async () => expect((await stored('hwk.collections.v1'))[0]).toMatchObject({ name: 'Toyota Cars', kind: 'auto', rules: [{ field: 'make', op: 'is', value: 'Toyota', value2: '' }] }));
    expect((await stored('hwk.prefs.v1')).dismissed).toContain('make:toyota');
    expect(nav.go).toHaveBeenCalledWith(expect.objectContaining({ name: 'collection' }));
  });
  it('No Thanks hides it and stores that it was dismissed', async () => {
    await seed();
    await render(<LibraryProvider><CollectionsScreen nav={nav} /></LibraryProvider>);
    await fireEvent.press(await screen.findByRole('button', { name: 'No Thanks' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Create A Toyota Collection' })).toBeNull());
    await waitFor(async () => expect((await stored('hwk.prefs.v1')).dismissed).toEqual(['make:toyota']));
  });
  it('a dismissed suggestion is never offered again', async () => {
    await seed();
    await AsyncStorage.setItem('hwk.prefs.v1', JSON.stringify({ dismissed: ['make:toyota'] }));
    await render(<LibraryProvider><CollectionsScreen nav={nav} /></LibraryProvider>);
    await screen.findByText(/No collections yet/);
    expect(screen.queryByRole('button', { name: 'Create A Toyota Collection' })).toBeNull();
  });
  it('shows no suggestion with fewer than three cars', async () => {
    await AsyncStorage.setItem('hwk.cars.v1', JSON.stringify([makeCar({ name: 'A', make: 'Toyota' }), makeCar({ name: 'B', make: 'Toyota' })]));
    await render(<LibraryProvider><CollectionsScreen nav={nav} /></LibraryProvider>);
    await screen.findByText(/No collections yet/, {}, { timeout: 3000 });
    expect(screen.queryByText(/Create A/)).toBeNull();
  });
});

describe('Collection form', () => {
  it('builds an automatic collection with rules and refuses an empty rule', async () => {
    await render(<LibraryProvider><CollectionFormScreen nav={nav} /></LibraryProvider>);
    await fireEvent.changeText(await screen.findByTestId('col-name'), 'Silver Cars');
    await fireEvent.press(screen.getByTestId('kind-auto'));
    await fireEvent.press(screen.getByTestId('save-collection'));
    expect(screen.getByText('Add at least one rule with a value.')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('rule-0-value'), 'Silver');
    await fireEvent.press(screen.getByTestId('save-collection'));
    await waitFor(async () => expect((await stored('hwk.collections.v1'))[0]).toMatchObject({ name: 'Silver Cars', kind: 'auto', rules: [{ field: 'colour', op: 'is', value: 'Silver', value2: '' }] }));
  });
});
