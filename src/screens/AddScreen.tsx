import React, { useState } from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Body, Button, Card, Chip, Field, Title } from '../components/ui';
import { CarPhoto } from '../components/CarPhoto';
import { useLibrary } from '../storage/LibraryContext';
import { CONDITIONS, LINES, VEHICLE_TYPES, makeCar, today } from '../lib/library';
import { colourNote, describeGuess, parseLensText, type LensGuess } from '../lib/lens';
import { toSmallDataUri } from '../lib/photo';
import type { Car, Condition, Line, TreasureHunt, VehicleType } from '../lib/types';
import type { Nav } from '../nav';

type Form = Omit<Car, 'quantity' | 'tags'> & { quantity: string; tags: string };

export const LENS_URL = 'https://lens.google.com/';

export function AddScreen({ nav, initial, editId }: { nav: Nav; initial?: Partial<Car>; editId?: string }) {
  const { cars, prefs, upsert, rememberPrefs } = useLibrary();
  const existing = editId ? cars.find((c) => c.id === editId) : undefined;
  const base = existing ?? makeCar({
    status: 'owned', quantity: 1, series: prefs.lastSeries, year: prefs.lastYear, line: prefs.lastLine, condition: prefs.lastCondition,
    vehicleType: 'car', dateAcquired: today(), ...initial,
  });
  const [f, setF] = useState<Form>({ ...base, quantity: String(base.quantity), tags: base.tags.join(', ') });
  const [photo, setPhoto] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [more, setMore] = useState(!!existing);
  const [lensOpen, setLensOpen] = useState(false);
  const [lensText, setLensText] = useState('');
  const [guess, setGuess] = useState<LensGuess | null>(null);
  const set = (k: keyof Form) => (v: string) => setF((o) => ({ ...o, [k]: v }));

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
    } catch {
      setErr('Could not use that photo. Try another one.');
    }
  };

  const openLens = () => { Linking.openURL(LENS_URL).catch(() => setErr('Could not open Google Lens. Open it yourself, then paste its answer here.')); };
  const readLens = () => setGuess(parseLensText(lensText));
  // Using the guess only fills the form. Nothing is saved until Save is pressed.
  const useGuess = () => {
    if (!guess) return;
    setF((o) => ({
      ...o,
      colour: guess.colour || o.colour,
      modelYear: guess.modelYear || o.modelYear,
      make: guess.make || o.make,
      model: guess.model || o.model,
      line: (guess.line || o.line) as Line,
      vehicleType: ((guess.vehicleType || o.vehicleType) as VehicleType),
      name: o.name.trim() ? o.name : [guess.make, guess.model].filter(Boolean).join(' '),
    }));
    setMore(true);
    setGuess(null);
    setLensOpen(false);
  };

  const save = async () => {
    if (!f.name.trim()) { setErr('Add a name first.'); return; }
    const owned = f.status === 'owned';
    const car = makeCar({ ...f, quantity: owned ? Math.max(1, Number.parseInt(f.quantity, 10) || 1) : 0 });
    await upsert(car, photo);
    rememberPrefs({ lastSeries: car.series, lastYear: car.year, lastLine: car.line, lastCondition: car.condition });
    nav.back();
  };

  const status = f.status;
  const chips = <K extends string>(label: string, list: { key: K; label: string }[], value: string, onPick: (k: K) => void, allowClear = true) => (
    <>
      <Body dim style={{ marginBottom: 6 }}>{label}</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginBottom: 12 }}>
        {list.map((x) => <Chip key={x.key} label={x.label} selected={value === x.key} onPress={() => onPick(allowClear && value === x.key ? ('' as K) : x.key)} />)}
      </View>
    </>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Title>{existing ? 'Edit Car' : 'Add A Car'}</Title>
      <View style={{ marginBottom: 12, gap: 8 }}>
        {photo ? <Image source={{ uri: photo }} accessibilityLabel="Photo of this car" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 10 }} /> : existing ? <CarPhoto id={existing.id} name={existing.name} wide /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Take A Photo" onPress={() => pick(true)} />
          <Button label="Choose A Photo" kind="secondary" onPress={() => pick(false)} />
          <Button label={lensOpen ? 'Hide Google Lens Help' : 'Use Google Lens'} kind="secondary" onPress={() => setLensOpen((v) => !v)} testID="lens-toggle" />
        </View>
      </View>

      {lensOpen ? (
        <Card style={{ gap: 8, marginBottom: 12 }}>
          <Title level={2}>Paste A Lens Answer</Title>
          <Body dim>This app has no connection to Google Lens. Open Lens, share your photo to it, copy the title it shows (for example "silver 1989 Toyota Corolla"), and paste it here.</Body>
          <Button label="Open Google Lens" kind="secondary" onPress={openLens} hint="Opens Google Lens in your browser or the Google app" />
          <Field label="Lens Answer" value={lensText} onChangeText={(v) => { setLensText(v); setGuess(null); }} placeholder="silver 1989 Toyota Corolla" testID="lens-text" />
          <Button label="Read This Answer" onPress={readLens} disabled={!lensText.trim()} testID="lens-read" />
          {guess ? (
            <View accessibilityLiveRegion="polite" testID="lens-guess" style={{ gap: 8 }}>
              <Body>{guess.found ? `My guess: ${describeGuess(guess)}.` : 'Could not find a colour, make, model or year in that title. Type the details in the form below.'}</Body>
              {colourNote(guess) ? <Body dim testID="lens-note">{colourNote(guess)}</Body> : null}
              {guess.found ? <Body dim>Check it, then press Use These. You can edit every field before saving.</Body> : null}
              {guess.found ? <Button label="Use These" onPress={useGuess} testID="lens-use" /> : null}
            </View>
          ) : null}
        </Card>
      ) : null}

      <Field label="Name" value={f.name} onChangeText={set('name')} placeholder="Silver Corolla" testID="f-name" />
      <Field label="Series" value={f.series} onChangeText={set('series')} placeholder="Series name" testID="f-series" />
      <Body dim style={{ marginBottom: 6 }}>Status</Body>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        <Chip label="Have It" selected={status === 'owned'} onPress={() => setF((o) => ({ ...o, status: 'owned', quantity: o.quantity === '0' ? '1' : o.quantity }))} />
        <Chip label="Wishlist" selected={status === 'wishlist'} onPress={() => setF((o) => ({ ...o, status: 'wishlist' }))} />
        <Chip label="Neither" selected={status === 'none'} onPress={() => setF((o) => ({ ...o, status: 'none' }))} />
      </View>
      {status === 'owned' ? <Field label="How Many Do You Own" value={f.quantity} onChangeText={set('quantity')} keyboardType="number-pad" testID="f-qty" /> : null}

      <Button label={more ? 'Hide More Details' : 'More Details'} kind="secondary" onPress={() => setMore((v) => !v)} testID="more-toggle" style={{ marginBottom: 12 }} />
      {more ? (
        <View testID="more-details">
          <Field label="Colour" value={f.colour} onChangeText={set('colour')} placeholder="Silver" testID="f-colour" />
          <Field label="Make" value={f.make} onChangeText={set('make')} placeholder="Toyota" testID="f-make" />
          <Field label="Model" value={f.model} onChangeText={set('model')} placeholder="Corolla" testID="f-model" />
          <Field label="Model Year" value={f.modelYear} onChangeText={set('modelYear')} keyboardType="number-pad" placeholder="1989" testID="f-modelyear" />
          <Field label="Release Year" value={f.year} onChangeText={set('year')} keyboardType="number-pad" testID="f-year" />
          <Field label="Toy Number" value={f.toyNumber} onChangeText={set('toyNumber')} autoCapitalize="characters" testID="f-toy" />
          {chips<Line>('Line', LINES, f.line, (k) => setF((o) => ({ ...o, line: k })), false)}
          {chips<VehicleType>('Vehicle Type', VEHICLE_TYPES, f.vehicleType, (k) => setF((o) => ({ ...o, vehicleType: k })), false)}
          {chips<Condition>('Condition', CONDITIONS, f.condition, (k) => setF((o) => ({ ...o, condition: k })))}
          <Body dim style={{ marginBottom: 6 }}>Treasure Hunt</Body>
          <View style={{ flexDirection: 'row', marginBottom: 12 }}>
            {([['none', 'Regular'], ['th', 'TH'], ['sth', 'Super TH']] as [TreasureHunt, string][]).map(([k, l]) => (
              <Chip key={k} label={l} selected={f.treasureHunt === k} onPress={() => setF((o) => ({ ...o, treasureHunt: k }))} />
            ))}
          </View>
          <Field label="Date Acquired (YYYY-MM-DD)" value={f.dateAcquired} onChangeText={set('dateAcquired')} placeholder="2026-12-30" testID="f-date" />
          <Field label="Price Paid (Optional)" value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" testID="f-price" />
          <Field label="Tags (Separate With Commas)" value={f.tags} onChangeText={set('tags')} placeholder="jdm, daily" testID="f-tags" />
          <Field label="Barcode (Optional)" value={f.barcode} onChangeText={set('barcode')} keyboardType="number-pad" />
          <Field label="Notes" value={f.notes} onChangeText={set('notes')} multiline />
        </View>
      ) : null}
      {err ? <Body style={{ marginBottom: 8 }} accessibilityLiveRegion="assertive">{err}</Body> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="Save" onPress={save} testID="save-car" />
        <Button label="Cancel" kind="secondary" onPress={nav.back} />
      </View>
    </ScrollView>
  );
}
