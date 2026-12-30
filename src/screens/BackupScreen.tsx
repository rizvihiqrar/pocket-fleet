import React, { useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Body, Button, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { fromCsv, toCsv } from '../lib/csv';
import { shareTextFile } from '../share';
import type { Nav } from '../nav';

export function BackupScreen({ nav }: { nav: Nav }) {
  const { cars, importCars, addSamples } = useLibrary();
  const [msg, setMsg] = useState('');

  const doExport = async () => {
    try { await shareTextFile('hot-wheels-keeper.csv', toCsv(cars)); setMsg(`Exported ${cars.length} cars.`); }
    catch { setMsg('Could not export on this device.'); }
  };
  const doImport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (res.canceled || !res.assets[0]) return;
      const a = res.assets[0];
      const text = Platform.OS === 'web' && a.file ? await a.file.text() : await new File(a.uri).text();
      const { cars: incoming, skipped } = fromCsv(text);
      await importCars(incoming);
      setMsg(`Imported ${incoming.length} cars.${skipped.length ? ` Skipped ${skipped.length} rows with no name (lines ${skipped.join(', ')}).` : ''}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not read that file.');
    }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <Title>Backup</Title>
      <Body dim>Your library lives only on this device. Export a CSV now and then, and keep it somewhere safe. The id column keeps your printed QR labels working after a restore.</Body>
      <Button label="Export CSV" onPress={doExport} testID="export-csv" />
      <Button label="Import CSV" kind="secondary" onPress={doImport} hint="Merges by id; imported rows win" testID="import-csv" />
      <Button label="Add Sample Entries" kind="secondary" onPress={async () => setMsg(`Added ${await addSamples()} sample entries.`)} hint="About 20 real model names to look around with" />
      {msg ? <Body accessibilityLiveRegion="polite" testID="backup-msg">{msg}</Body> : null}
      <Body dim>{`${cars.length} cars in the library.`}</Body>
    </ScrollView>
  );
}
