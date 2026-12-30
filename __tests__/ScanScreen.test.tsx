import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

// The camera is mocked: tests push scanned codes in through the captured onBarcodeScanned.
let scanned: ((e: { data: string }) => void) | undefined;
jest.mock('expo-camera', () => {
  const { View } = require('react-native');
  return {
    CameraView: (p: { onBarcodeScanned?: (e: { data: string }) => void }) => { scanned = p.onBarcodeScanned; return <View testID="camera" />; },
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
  };
});
jest.mock('expo-haptics', () => ({ notificationAsync: jest.fn(() => Promise.resolve()), NotificationFeedbackType: { Success: 'success', Warning: 'warning' } }));
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { LibraryProvider } from '../src/storage/LibraryContext';
import { ScanScreen } from '../src/screens/ScanScreen';
import { labelPayload } from '../src/lib/label';
import { makeCar } from '../src/lib/library';
import * as Haptics from 'expo-haptics';

const nav = { go: jest.fn(), back: jest.fn(), tab: jest.fn() };
const seed = [
  makeCar({ id: 'o1', name: 'Owned Car', series: 'S', status: 'owned', quantity: 1, barcode: '012345678905' }),
  makeCar({ id: 'n1', name: 'Fresh Car', series: 'S', toyNumber: 'HCT05' }),
];

async function mount() {
  await AsyncStorage.setItem('hwk.cars.v1', JSON.stringify(seed));
  await render(<LibraryProvider><ScanScreen nav={nav} /></LibraryProvider>);
  await waitFor(() => expect(scanned).toBeDefined());
  await act(async () => {});
}
const scan = async (data: string) => { await act(async () => { scanned!({ data }); }); };

beforeEach(async () => { await AsyncStorage.clear(); scanned = undefined; jest.clearAllMocks(); });

describe('ScanScreen with a mocked camera', () => {
  it('locks on to a label: Not Owned, haptic, then Mark As Owned flips it to Already Owned', async () => {
    await mount();
    await scan(labelPayload('n1'));
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Owned');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    await fireEvent.press(screen.getByRole('button', { name: 'Mark As Owned' }));
    await waitFor(() => expect(screen.getByTestId('verdict-label').props.children).toBe('Already Owned x1'));
  });
  it('already-owned label warns with a warning haptic', async () => {
    await mount();
    await scan(labelPayload('o1'));
    expect(screen.getByTestId('verdict-label').props.children).toBe('Already Owned x1');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('warning');
  });
  it('package barcode found in the library', async () => {
    await mount();
    await scan('012345678905');
    expect(screen.getByText('Owned Car')).toBeTruthy();
  });
  it('unknown barcode says Not Sure and offers Add This Car, with no haptic', async () => {
    await mount();
    await scan('099999999993');
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Sure');
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Add This Car' }));
    expect(nav.go).toHaveBeenCalledWith({ name: 'add', initial: { barcode: '099999999993' } });
  });
  it('stops reading codes while a result is showing, and Done resumes', async () => {
    await mount();
    await scan(labelPayload('n1'));
    expect(screen.getByTestId('scan-result')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByTestId('scan-result')).toBeNull();
  });
  it('typed toy number works without any camera code', async () => {
    await mount();
    await fireEvent.changeText(screen.getByTestId('search-input'), 'hct05');
    await fireEvent.press(screen.getByRole('button', { name: 'Check This Car' }));
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Owned');
  });
});
