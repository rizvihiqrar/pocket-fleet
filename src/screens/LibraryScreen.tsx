import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { Body, Button, Chip, Field, Ring, Title, Card } from '../components/ui';
import { Tile } from '../components/Tile';
import { useLibrary } from '../storage/LibraryContext';
import { applyFilter, FILTERS, groupBySeries, searchCars, type Filter } from '../lib/library';
import { GROUPS, SORTS, groupLibrary, type GroupBy, type SortBy } from '../lib/group';
import { addCars, newManual, validName } from '../lib/collections';
import type { Nav } from '../nav';

export function LibraryScreen({ nav }: { nav: Nav }) {
  const { cars, addSamples, ready, collections, saveCollection } = useLibrary();
  const [filter, setFilter] = useState<Filter>('all');
  const [by, setBy] = useState<GroupBy>('series');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [q, setQ] = useState('');
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [newName, setNewName] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const groups = useMemo(() => groupLibrary(searchCars(applyFilter(cars, filter), q), by, sortBy), [cars, filter, q, by, sortBy]);
  // Series rings use the whole series, not just the filtered cars.
  const totals = useMemo(() => new Map(groupBySeries(cars).map((r) => [r.series, r])), [cars]);
  const manual = collections.filter((c) => c.kind === 'manual');

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const stopSelecting = () => { setSelecting(false); setPicked([]); setNewName(''); setErr(''); };

  const addToExisting = async (id: string) => {
    const c = manual.find((x) => x.id === id)!;
    await saveCollection(addCars(c, picked));
    setMsg(`Added ${picked.length} ${picked.length === 1 ? 'car' : 'cars'} to ${c.name}.`);
    stopSelecting();
  };
  const addToNew = async () => {
    const e = validName(newName, collections);
    if (e) { setErr(e); return; }
    await saveCollection(addCars(newManual(newName), picked));
    setMsg(`Created ${newName.trim()} with ${picked.length} ${picked.length === 1 ? 'car' : 'cars'}.`);
    stopSelecting();
  };

  const header = (
    <View style={{ gap: 6 }}>
      <Title>Library</Title>
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Name, make, series or toy number" returnKeyType="search" />
      <Body dim style={{ marginBottom: 4 }}>Filter</Body>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="toolbar" accessibilityLabel="Filters" style={{ marginBottom: 6 }}>
        {FILTERS.map((f) => <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} testID={`filter-${f.key}`} />)}
      </ScrollView>
      <Body dim style={{ marginBottom: 4 }}>Group By</Body>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="toolbar" accessibilityLabel="Group by" style={{ marginBottom: 6 }}>
        {GROUPS.map((g) => <Chip key={g.key} label={g.label} selected={by === g.key} onPress={() => setBy(g.key)} testID={`group-${g.key}`} />)}
      </ScrollView>
      <Body dim style={{ marginBottom: 4 }}>Sort By (Blanks Last)</Body>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="toolbar" accessibilityLabel="Sort by" style={{ marginBottom: 6 }}>
        {SORTS.map((o) => <Chip key={o.key} label={o.label} selected={sortBy === o.key} onPress={() => setSortBy(o.key)} testID={`sort-${o.key}`} />)}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {cars.length ? <Button label={selecting ? 'Cancel Selecting' : 'Select Cars'} kind="secondary" onPress={() => (selecting ? stopSelecting() : setSelecting(true))} testID="select-toggle" /> : null}
      </View>
      {msg ? <Body accessibilityLiveRegion="polite" testID="library-msg">{msg}</Body> : null}
      {selecting ? (
        <Card style={{ gap: 8, marginBottom: 8 }}>
          <Body testID="select-count">{picked.length} selected. Tap cars to choose them.</Body>
          {picked.length ? (
            <>
              <Body dim>Add them to a collection</Body>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {manual.map((c) => <Button key={c.id} label={`Add To ${c.name}`} kind="secondary" onPress={() => addToExisting(c.id)} />)}
              </View>
              <Field label="Or Start A New Collection" value={newName} onChangeText={setNewName} placeholder="Japanese Cars" testID="new-col-name" />
              {err ? <Body accessibilityLiveRegion="assertive">{err}</Body> : null}
              <Button label="Create Collection" onPress={addToNew} testID="create-from-selection" />
            </>
          ) : null}
        </Card>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={groups}
      initialNumToRender={40}
      keyExtractor={(g) => g.key}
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
        const tot = by === 'series' ? totals.get(item.title === 'No Series' ? 'No Series' : item.title) : undefined;
        return (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              {by === 'series' && tot ? <Ring owned={tot.owned} total={tot.total} /> : null}
              <View style={{ flex: 1 }}>
                <Title level={2}>{item.title}</Title>
                <Body dim>{by === 'series' && tot ? `${tot.owned} of ${tot.total}` : `${item.total} ${item.total === 1 ? 'car' : 'cars'}, ${item.owned} owned`}</Body>
              </View>
              {by === 'series' ? <Button label="Labels" kind="secondary" onPress={() => nav.go({ name: 'labels', by: 'series', value: item.title })} hint={`Print labels for ${item.title}`} /> : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {item.cars.map((c) => <Tile key={c.id} car={c} selecting={selecting} selected={picked.includes(c.id)} onPress={() => (selecting ? toggle(c.id) : nav.go({ name: 'detail', id: c.id }))} />)}
            </View>
          </Card>
        );
      }}
    />
  );
}
