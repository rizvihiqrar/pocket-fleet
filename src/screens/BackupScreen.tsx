import React, { useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Body, Button, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { fromCsv, toCsv } from '../lib/csv';
import { membershipsByCar } from '../lib/collections';
import { fromBackup, isBackup, toBackup } from '../lib/backup';
import { shareTextFile } from '../share';
import type { Nav } from '../nav';

export function BackupScreen({ nav }: { nav: Nav }) {
  const { cars, collections, prefs, importCsv, importBackup, addSamples } = useLibrary();
  const [msg, setMsg] = useState('');

  const doExport = async () => {
    try { await shareTextFile('pocket-fleet.csv', toCsv(cars, membershipsByCar(collections))); setMsg(`Exported ${cars.length} cars.`); }
    catch { setMsg('Could not export on this device.'); }
  };
  const doExportBackup = async () => {
    try { await shareTextFile('pocket-fleet-backup.json', toBackup(cars, collections, prefs.dismissed), 'application/json'); setMsg(`Exported ${cars.length} cars and ${collections.length} collections.`); }
    catch { setMsg('Could not export on this device.'); }
  };
  const doImport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (res.canceled || !res.assets[0]) return;
      const a = res.assets[0];
      const text = Platform.OS === 'web' && a.file ? await a.file.text() : await new File(a.uri).text();
      if (isBackup(text)) {
        const b = fromBackup(text);
        await importBackup(b.cars, b.collections, b.dismissed);
        setMsg(`Imported ${b.cars.length} cars and ${b.collections.length} collections.`);
        return;
      }
      const { cars: incoming, skipped, memberships } = fromCsv(text);
      await importCsv(incoming, memberships);
      setMsg(`Imported ${incoming.length} cars.${skipped.length ? ` Skipped ${skipped.length} rows with no name (lines ${skipped.join(', ')}).` : ''}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not read that file.');
    }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <Title>Backup</Title>
      <Body dim>Your library lives only on this device. Export your cars as a CSV now and then, and keep it somewhere safe. The id column keeps your printed QR labels working after a restore. The CSV also lists each car's manual collections. The full backup (a JSON file) keeps everything, including automatic collection rules and dismissed suggestions, and opens in the web version too.</Body>
      <Button label="Export CSV" onPress={doExport} testID="export-csv" />
      <Button label="Export Full Backup" kind="secondary" onPress={doExportBackup} testID="export-backup" hint="One JSON file with cars, collections, rules and dismissed suggestions" />
      <Button label="Import CSV Or Backup" kind="secondary" onPress={doImport} hint="Works for both files and for files from the web version. Merges by id; imported rows win; nothing is deleted" testID="import-csv" />
      <Button label="Add Sample Entries" kind="secondary" onPress={async () => setMsg(`Added ${await addSamples()} sample entries.`)} hint="About 20 real model names to look around with" />
      {msg ? <Body accessibilityLiveRegion="polite" testID="backup-msg">{msg}</Body> : null}
      <Body dim>{`${cars.length} cars and ${collections.length} collections in the library.`}</Body>
    </ScrollView>
  );
}
