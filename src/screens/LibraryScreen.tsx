import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { Body, Button, Chip, Field, Ring, Title, Card } from '../components/ui';
import { CarPhoto } from '../components/CarPhoto';
import { useLibrary } from '../storage/LibraryContext';
import { applyFilter, FILTERS, groupBySeries, isOwned, searchCars, type Filter } from '../lib/library';
import type { Nav } from '../nav';
import type { Car } from '../lib/types';
import { FONT, useTheme } from '../theme';

function Tile({ car, onPress }: { car: Car; onPress: () => void }) {
  const t = useTheme();
  const status = isOwned(car) ? (car.quantity > 1 ? `Owned x${car.quantity}` : 'Owned') : car.status === 'wishlist' ? 'Wishlist' : 'Missing';
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} testID="car-tile" style={{ width: '31%', minHeight: 44 }}
    >
      <CarPhoto id={car.id} name={car.name} wide decorative />
      <Text numberOfLines={1} style={{ fontFamily: FONT, color: t.text, fontSize: 13, fontWeight: '600', marginTop: 4 }}>{car.name}</Text>
      <Text style={{ fontFamily: FONT, color: isOwned(car) ? t.tone.green : t.sub, fontSize: 12 }}>{status}{car.treasureHunt !== 'none' ? ' ' + car.treasureHunt.toUpperCase() : ''}</Text>
    </Pressable>
  );
}

export function LibraryScreen({ nav }: { nav: Nav }) {
  const { cars, addSamples, ready } = useLibrary();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => groupBySeries(searchCars(applyFilter(cars, filter), q)), [cars, filter, q]);
  // Completion counts use the whole series, not just the filtered cars.
  const totals = useMemo(() => new Map(groupBySeries(cars).map((r) => [r.series, r])), [cars]);

  const header = (
    <View style={{ gap: 6 }}>
      <Title>Library</Title>
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Name, series or toy number" returnKeyType="search" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="toolbar" accessibilityLabel="Filters" style={{ marginBottom: 10 }}>
        {FILTERS.map((f) => <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} testID={`filter-${f.key}`} />)}
      </ScrollView>
    </View>
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.series}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListHeaderComponent={header}
      ListEmptyComponent={ready ? (
        <Card style={{ gap: 10 }}>
          <Body>{cars.length ? 'No cars match this filter.' : 'Your library is empty. Add your first car, or load the built-in sample entries to look around.'}</Body>
          {cars.length ? null : (<>
            <Button label="Add A Car" onPress={() => nav.go({ name: 'add' })} />
            <Button label="Add Sample Entries" kind="secondary" onPress={() => addSamples()} />
          </>)}
        </Card>
      ) : undefined}
      ListFooterComponent={cars.length ? <Button label="Add A Car" onPress={() => nav.go({ name: 'add' })} style={{ marginTop: 8 }} /> : undefined}
      renderItem={({ item }) => {
        const tot = totals.get(item.series)!;
        return (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <Ring owned={tot.owned} total={tot.total} />
              <View style={{ flex: 1 }}>
                <Title level={2}>{item.series}</Title>
                <Body dim>{`${tot.owned} of ${tot.total}`}</Body>
              </View>
              <Button label="Labels" kind="secondary" onPress={() => nav.go({ name: 'labels', by: 'series', value: item.series })} hint={`Print labels for ${item.series}`} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {item.cars.map((c) => <Tile key={c.id} car={c} onPress={() => nav.go({ name: 'detail', id: c.id })} />)}
            </View>
          </Card>
        );
      }}
    />
  );
}
