import React from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { mostDuplicated, statsByYear, summary } from '../lib/library';
import type { Nav } from '../nav';

const Stat = ({ n, label }: { n: number; label: string }) => (
  <Card style={{ width: '48%' }}><Title>{String(n)}</Title><Body dim>{label}</Body></Card>
);

export function StatsScreen({ nav }: { nav: Nav }) {
  const { cars } = useLibrary();
  const s = summary(cars);
  const years = statsByYear(cars);
  const dup = mostDuplicated(cars);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <Title>Stats</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat n={s.total} label="Cars In Library" />
        <Stat n={s.owned} label="Owned" />
        <Stat n={s.wishlist} label="On Wishlist" />
        <Stat n={s.duplicates} label="With Duplicates" />
        <Stat n={s.th + s.sth} label="Treasure Hunts" />
        <Stat n={s.thFound} label="Treasure Hunts Found" />
      </View>
      <Title level={2}>By Year (Owned)</Title>
      {years.length ? years.map((y) => <Body key={y.year}>{y.year}: {y.count}</Body>) : <Body dim>No owned cars yet.</Body>}
      <Title level={2}>Most Duplicated</Title>
      {dup.length ? dup.map((c) => <Body key={c.id}>{c.name}: x{c.quantity}</Body>) : <Body dim>No duplicates.</Body>}
    </ScrollView>
  );
}
