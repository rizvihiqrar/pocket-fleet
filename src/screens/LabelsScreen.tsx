import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Chip, Title } from '../components/ui';
import { CarQr } from '../components/Qr';
import { useLibrary } from '../storage/LibraryContext';
import { labelSheetHtml, selectLabelCars, type LabelBy } from '../lib/label';
import { groupBySeries } from '../lib/library';
import { qrSvg } from '../lib/qrSvg';
import { printOrShareHtml } from '../share';
import type { Nav } from '../nav';
import { useTheme } from '../theme';
import { Text } from 'react-native';

export function LabelsScreen({ nav, by: by0, value: value0 }: { nav: Nav; by?: LabelBy; value?: string }) {
  const t = useTheme();
  const { cars } = useLibrary();
  const [by, setBy] = useState<LabelBy>(by0 ?? 'all');
  const [value, setValue] = useState(value0 ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const series = useMemo(() => groupBySeries(cars).map((r) => r.series), [cars]);
  const picked = selectLabelCars(cars, by, value);

  const print = async () => {
    setBusy(true); setErr('');
    try { await printOrShareHtml(labelSheetHtml(picked, (p) => qrSvg(p))); }
    catch { setErr('Could not make the label sheet on this device.'); }
    setBusy(false);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <Title>Labels</Title>
      <Body dim>Stick a small QR label on each car's case or storage slot. Scan it to see if you own it.</Body>
      <View style={{ flexDirection: 'row' }}>
        <Chip label="All Cars" selected={by === 'all'} onPress={() => setBy('all')} />
        <Chip label="By Series" selected={by === 'series'} onPress={() => { setBy('series'); setValue(series[0] ?? ''); }} />
        <Chip label="One Car" selected={by === 'car'} onPress={() => { setBy('car'); setValue(cars[0]?.id ?? ''); }} />
      </View>
      {by === 'series' ? <ScrollView horizontal>{series.map((s) => <Chip key={s} label={s} selected={value === s} onPress={() => setValue(s)} />)}</ScrollView> : null}
      {by === 'car' ? <ScrollView horizontal>{cars.map((c) => <Chip key={c.id} label={c.name} selected={value === c.id} onPress={() => setValue(c.id)} />)}</ScrollView> : null}
      <Body testID="label-count">{picked.length} {picked.length === 1 ? 'label' : 'labels'} ready</Body>
      <Button label="Print Or Share Label Sheet" onPress={print} disabled={!picked.length || busy} testID="print-labels" hint="Makes a printable sheet of QR labels" />
      {err ? <Body accessibilityLiveRegion="assertive">{err}</Body> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} testID="label-preview">
        {picked.slice(0, 24).map((c) => (
          <View key={c.id} style={{ width: 150, gap: 4 }}>
            <CarQr id={c.id} name={c.name} size={110} />
            <Text style={{ color: t.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{c.name}</Text>
            <Text style={{ color: t.sub, fontSize: 12 }} numberOfLines={1}>{c.series || 'No Series'}</Text>
          </View>
        ))}
      </View>
      {picked.length > 24 ? <Body dim>Showing the first 24. The sheet has all {picked.length}.</Body> : null}
    </ScrollView>
  );
}
