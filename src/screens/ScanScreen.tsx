import React, { useCallback, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CameraScanner } from '../components/CameraScanner';
import { ScanResult, type ScanOutcome } from '../components/ScanResult';
import { Body, Button, Field, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { matchCode, matchText } from '../lib/matcher';
import { markOwned, shopVerdict } from '../lib/library';
import { barcodeKey } from '../lib/matcher';
import type { Nav } from '../nav';
import type { Car } from '../lib/types';

export function ScanScreen({ nav }: { nav: Nav }) {
  const { cars, upsert } = useLibrary();
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [query, setQuery] = useState('');

  const buzz = (tone: string) => {
    if (Platform.OS === 'web') return;
    const kind = tone === 'red' ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success;
    Haptics.notificationAsync(kind).catch(() => {});
  };

  const onCode = useCallback((text: string) => {
    const result = matchCode(text, cars);
    if (result.outcome === 'match') buzz(shopVerdict(result.car).tone);
    setOutcome({ result, code: text, isBarcode: barcodeKey(text).length === 12 && !text.startsWith('hwk:') });
  }, [cars]);

  const onSearch = () => {
    if (!query.trim()) return;
    setOutcome({ result: matchText(query, cars), code: query, isBarcode: false });
  };

  const own = async (car: Car) => {
    const next = markOwned(car);
    await upsert(next);
    setOutcome({ result: { outcome: 'match', car: next, via: 'label', reason: 'Updated.', candidates: [] }, code: '', isBarcode: false });
  };

  const tone = outcome ? shopVerdict(outcome.result.car).tone : 'none';
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Title>Scan</Title>
      <CameraScanner active={!outcome} onCode={onCode} frameTone={outcome ? tone : 'none'} />
      {outcome ? (
        <ScanResult
          outcome={outcome}
          onMarkOwned={own}
          onOpen={(c) => nav.go({ name: 'detail', id: c.id })}
          onAddNew={(code) => nav.go({ name: 'add', initial: { barcode: code } })}
          onSearch={() => setOutcome(null)}
          onDismiss={() => { setOutcome(null); setQuery(''); }}
        />
      ) : (
        <Body dim>Many loose cars have no barcode, and a card barcode is the same for every car in a case. Your own QR labels are the sure way.</Body>
      )}
      <View style={{ gap: 8 }}>
        <Field label="Type The Toy Number Or Name" value={query} onChangeText={setQuery} autoCapitalize="characters" returnKeyType="search" onSubmitEditing={onSearch} testID="search-input" />
        <Button label="Check This Car" kind={outcome ? 'secondary' : 'primary'} onPress={onSearch} disabled={!query.trim()} />
      </View>
    </ScrollView>
  );
}
