import React from 'react';
import { Text, View } from 'react-native';
import type { Car } from '../lib/types';
import type { MatchResult } from '../lib/matcher';
import { shopVerdict } from '../lib/library';
import { Body, Button, Card } from './ui';
import { FONT, useTheme } from '../theme';

export interface ScanOutcome {
  result: MatchResult;
  code: string; // what was scanned or typed
  isBarcode: boolean; // a package barcode: offer Add This Car
}

interface Props {
  outcome: ScanOutcome;
  onMarkOwned: (car: Car) => void;
  onOpen: (car: Car) => void;
  onAddNew: (code: string) => void;
  onSearch: () => void;
  onDismiss: () => void;
}

// The shop-trip answer. Tone colours the frame, but the icon and the words say the same thing.
export function ScanResult({ outcome, onMarkOwned, onOpen, onAddNew, onSearch, onDismiss }: Props) {
  const t = useTheme();
  const { result } = outcome;
  const car = result.car;
  const v = shopVerdict(car);
  const colour = t.tone[v.tone];
  return (
    <View testID="scan-result" accessibilityLiveRegion="polite" role="status" style={{ borderColor: colour, borderWidth: 3, borderRadius: 16, backgroundColor: t.toneBg[v.tone], padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ color: colour, fontSize: 26, marginRight: 10, fontFamily: FONT }}>{v.icon}</Text>
        <Text testID="verdict-label" style={{ color: colour, fontSize: 22, fontWeight: '700', fontFamily: FONT, flexShrink: 1 }}>{v.label}</Text>
      </View>
      {car ? (
        <>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '600', fontFamily: FONT }}>{car.name}</Text>
          <Body dim>{[car.series, car.toyNumber, car.year].filter(Boolean).join(' · ')}</Body>
          <Body style={{ marginTop: 4 }}>{v.text}</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {v.tone === 'red' ? (
              <>
                <Button label="View Car" onPress={() => onOpen(car)} />
                <Button label="Add Another Copy" kind="secondary" onPress={() => onMarkOwned(car)} />
              </>
            ) : (
              <>
                <Button label="Mark As Owned" onPress={() => onMarkOwned(car)} />
                <Button label="View Car" kind="secondary" onPress={() => onOpen(car)} />
              </>
            )}
            <Button label="Done" kind="secondary" onPress={onDismiss} />
          </View>
        </>
      ) : (
        <>
          <Body>{result.reason}</Body>
          {result.candidates.map((c) => (
            <Button key={c.id} label={`${c.name}${c.toyNumber ? ' ' + c.toyNumber : ''}`} kind="secondary" style={{ marginTop: 8, alignItems: 'flex-start' }} onPress={() => onOpen(c)} hint="Open this car" />
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {outcome.isBarcode ? <Button label="Add This Car" onPress={() => onAddNew(outcome.code)} hint="Starts a new car with this barcode filled in" /> : null}
            <Button label="Search By Hand" kind={outcome.isBarcode ? 'secondary' : 'primary'} onPress={onSearch} />
            <Button label="Done" kind="secondary" onPress={onDismiss} />
          </View>
        </>
      )}
    </View>
  );
}

export { Card };
