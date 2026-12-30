import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Body, Button, Chip, Field, Title } from '../components/ui';
import { CarPhoto } from '../components/CarPhoto';
import { Image } from 'react-native';
import { useLibrary } from '../storage/LibraryContext';
import { makeCar } from '../lib/library';
import { toSmallDataUri } from '../lib/photo';
import type { Car, TreasureHunt } from '../lib/types';
import type { Nav } from '../nav';

export function AddScreen({ nav, initial, editId }: { nav: Nav; initial?: Partial<Car>; editId?: string }) {
  const { cars, prefs, upsert, rememberPrefs } = useLibrary();
  const existing = editId ? cars.find((c) => c.id === editId) : undefined;
  const base = existing ?? makeCar({ status: 'owned', quantity: 1, series: prefs.lastSeries, year: prefs.lastYear, ...initial });
  const [f, setF] = useState({ ...base, quantity: String(base.quantity) } as Omit<Car, 'quantity'> & { quantity: string });
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const pick = async (camera: boolean) => {
    try {
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) { setErr('The camera is off. Allow it in Settings, or choose a photo from your library.'); return; }
      }
      const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      setPhoto(await toSmallDataUri(res.assets[0].uri));
      setErr('');
    } catch (e) {
      setErr('Could not use that photo. Try another one.');
    }
  };

  const save = async () => {
    if (!f.name.trim()) { setErr('Add a name first.'); return; }
    const car = makeCar({ ...f, quantity: f.status === 'owned' ? Math.max(1, Number.parseInt(f.quantity, 10) || 1) : f.status === 'wishlist' ? 0 : 0 });
    await upsert(car, photo);
    rememberPrefs({ lastSeries: car.series, lastYear: car.year });
    nav.back();
  };

  const status = f.status;
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Title>{existing ? 'Edit Car' : 'Add A Car'}</Title>
      <View style={{ marginBottom: 12, gap: 8 }}>
        {photo ? <Image source={{ uri: photo }} accessibilityLabel="Photo of this car" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 10 }} /> : existing ? <CarPhoto id={existing.id} name={existing.name} wide /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Take A Photo" onPress={() => pick(true)} />
          <Button label="Choose A Photo" kind="secondary" onPress={() => pick(false)} />
        </View>
      </View>
      <Field label="Name" value={f.name} onChangeText={set('name')} placeholder="Twin Mill" testID="f-name" />
      <Field label="Series" value={f.series} onChangeText={set('series')} placeholder="Series name" testID="f-series" />
      <Field label="Year" value={f.year} onChangeText={set('year')} keyboardType="number-pad" testID="f-year" />
      <Field label="Toy Number" value={f.toyNumber} onChangeText={set('toyNumber')} autoCapitalize="characters" testID="f-toy" />
      <Field label="Colour" value={f.colour} onChangeText={set('colour')} testID="f-colour" />
      <Field label="Barcode (Optional)" value={f.barcode} onChangeText={set('barcode')} keyboardType="number-pad" />
      <Body dim style={{ marginBottom: 6 }}>Status</Body>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Chip label="Have It" selected={status === 'owned'} onPress={() => setF((o) => ({ ...o, status: 'owned', quantity: o.quantity === '0' ? '1' : o.quantity }))} />
        <Chip label="Wishlist" selected={status === 'wishlist'} onPress={() => setF((o) => ({ ...o, status: 'wishlist' }))} />
        <Chip label="Neither" selected={status === 'none'} onPress={() => setF((o) => ({ ...o, status: 'none' }))} />
      </View>
      {status === 'owned' ? <Field label="How Many Do You Own" value={f.quantity} onChangeText={set('quantity')} keyboardType="number-pad" testID="f-qty" /> : null}
      <Body dim style={{ marginBottom: 6 }}>Treasure Hunt</Body>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        {([['none', 'Regular'], ['th', 'TH'], ['sth', 'Super TH']] as [TreasureHunt, string][]).map(([k, l]) => (
          <Chip key={k} label={l} selected={f.treasureHunt === k} onPress={() => setF((o) => ({ ...o, treasureHunt: k }))} />
        ))}
      </View>
      <Field label="Notes" value={f.notes} onChangeText={set('notes')} multiline />
      {err ? <Body style={{ marginBottom: 8 }} accessibilityLiveRegion="assertive">{err}</Body> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="Save" onPress={save} testID="save-car" />
        <Button label="Cancel" kind="secondary" onPress={nav.back} />
      </View>
    </ScrollView>
  );
}
