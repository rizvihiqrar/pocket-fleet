import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScanResult, type ScanOutcome } from '../src/components/ScanResult';
import { matchCode } from '../src/lib/matcher';
import { labelPayload } from '../src/lib/label';
import { makeCar } from '../src/lib/library';

const owned = makeCar({ id: 'o1', name: 'Owned Car', series: 'S', status: 'owned', quantity: 2 });
const fresh = makeCar({ id: 'n1', name: 'Fresh Car', series: 'S', barcode: '012345678905' });
const wish = makeCar({ id: 'w1', name: 'Wish Car', series: 'S', status: 'wishlist' });
const cars = [owned, fresh, wish];

const outcomeFor = (text: string): ScanOutcome => ({ result: matchCode(text, cars), code: text, isBarcode: !text.startsWith('hwk:') && text.replace(/\D/g, '').length >= 12 });
const handlers = () => ({ onMarkOwned: jest.fn(), onOpen: jest.fn(), onAddNew: jest.fn(), onSearch: jest.fn(), onDismiss: jest.fn() });

describe('ScanResult states (words and icon, not colour alone)', () => {
  it('green: Not Owned', async () => {
    const h = handlers();
    await render(<ScanResult outcome={outcomeFor(labelPayload('n1'))} {...h} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Owned');
    expect(screen.getByText('\u2714', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Safe to buy.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Mark As Owned' }));
    expect(h.onMarkOwned).toHaveBeenCalledWith(fresh);
  });
  it('red: Already Owned x2, do not buy a duplicate, primary action is View Car', async () => {
    const h = handlers();
    await render(<ScanResult outcome={outcomeFor(labelPayload('o1'))} {...h} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('Already Owned x2');
    expect(screen.getByText('\u2716', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Do not buy a duplicate.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark As Owned' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Another Copy' }));
    expect(h.onMarkOwned).toHaveBeenCalledWith(owned);
  });
  it('amber: On Wishlist', async () => {
    await render(<ScanResult outcome={outcomeFor(labelPayload('w1'))} {...handlers()} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('On Wishlist');
    expect(screen.getByText('\u2605', { includeHiddenElements: true })).toBeTruthy();
  });
  it('unknown barcode: Not Sure, offers Add This Car with the code and Search By Hand', async () => {
    const h = handlers();
    await render(<ScanResult outcome={outcomeFor('099999999993')} {...h} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Sure');
    await fireEvent.press(screen.getByRole('button', { name: 'Add This Car' }));
    expect(h.onAddNew).toHaveBeenCalledWith('099999999993');
    await fireEvent.press(screen.getByRole('button', { name: 'Search By Hand' }));
    expect(h.onSearch).toHaveBeenCalled();
  });
  it('tampered label: Not Sure, says it is not trusted, never names a car', async () => {
    await render(<ScanResult outcome={outcomeFor(labelPayload('o1').replace('o1', 'o2'))} {...handlers()} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Sure');
    expect(screen.getByText(/damaged or altered/)).toBeTruthy();
    expect(screen.queryByText('Owned Car')).toBeNull();
  });
  it('lists suggestions as buttons and never auto-picks', async () => {
    const h = handlers();
    const twin = [makeCar({ id: 'a', name: 'A', barcode: '012345678905' }), makeCar({ id: 'b', name: 'B', barcode: '012345678905' })];
    await render(<ScanResult outcome={{ result: matchCode('012345678905', twin), code: '012345678905', isBarcode: true }} {...h} />);
    expect(screen.getByTestId('verdict-label').props.children).toBe('Not Sure');
    await fireEvent.press(screen.getByRole('button', { name: 'B' }));
    expect(h.onOpen).toHaveBeenCalledWith(twin[1]);
  });
  it('is announced politely to screen readers', async () => {
    await render(<ScanResult outcome={outcomeFor(labelPayload('n1'))} {...handlers()} />);
    expect(screen.getByTestId('scan-result').props.accessibilityLiveRegion).toBe('polite');
  });
});
