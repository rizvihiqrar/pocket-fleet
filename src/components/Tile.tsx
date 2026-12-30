import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CarPhoto } from './CarPhoto';
import { isOwned } from '../lib/library';
import type { Car } from '../lib/types';
import { FONT, useTheme } from '../theme';

// One car in a grid. In select mode it is a checkbox, so choosing cars never needs colour alone.
export function Tile({ car, onPress, selecting, selected }: { car: Car; onPress: () => void; selecting?: boolean; selected?: boolean }) {
  const t = useTheme();
  const status = isOwned(car) ? (car.quantity > 1 ? `Owned x${car.quantity}` : 'Owned') : car.status === 'wishlist' ? 'Wishlist' : 'Missing';
  return (
    <Pressable
      accessibilityRole={selecting ? 'checkbox' : 'button'} accessibilityState={selecting ? { checked: !!selected } : undefined}
      onPress={onPress} testID="car-tile" style={{ width: '31%', minHeight: 44 }}
    >
      <View>
        <CarPhoto id={car.id} name={car.name} wide decorative />
        {selecting ? (
          <View aria-hidden style={{ position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: selected ? t.accent : t.text, backgroundColor: selected ? t.accent : t.card, alignItems: 'center', justifyContent: 'center' }}>
            {selected ? <Text style={{ color: t.onAccent, fontWeight: '700' }}>{'\u2714'}</Text> : null}
          </View>
        ) : null}
      </View>
      <Text numberOfLines={1} style={{ fontFamily: FONT, color: t.text, fontSize: 13, fontWeight: '600', marginTop: 4 }}>{car.name}</Text>
      <Text style={{ fontFamily: FONT, color: isOwned(car) ? t.tone.green : t.sub, fontSize: 12 }}>{status}{car.treasureHunt !== 'none' ? ' ' + car.treasureHunt.toUpperCase() : ''}</Text>
    </Pressable>
  );
}
