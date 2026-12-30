import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Chip, Field, Title } from '../components/ui';
import { Tile } from '../components/Tile';
import { useLibrary } from '../storage/LibraryContext';
import { collectionCars, collectionProgress, describeRule, toggleCar } from '../lib/collections';
import { searchCars } from '../lib/library';
import type { Nav } from '../nav';

export function CollectionDetailScreen({ id, nav }: { id: string; nav: Nav }) {
  const { cars, collections, saveCollection, deleteCollection } = useLibrary();
  const col = collections.find((c) => c.id === id);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState(false);
  const inside = useMemo(() => (col ? collectionCars(col, cars) : []), [col, cars]);
  if (!col) return <ScrollView contentContainerStyle={{ padding: 16 }}><Title>Collection Not Found</Title><Button label="Back" onPress={nav.back} /></ScrollView>;
  const p = collectionProgress(col, cars);
  const candidates = searchCars(cars, q);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <Title>{col.name}</Title>
      <Body dim testID="collection-summary">{`${col.kind === 'auto' ? 'Automatic' : 'Manual'}, ${p.total} ${p.total === 1 ? 'car' : 'cars'}, ${p.owned} owned`}</Body>
      {col.kind === 'auto' ? (
        <Card style={{ gap: 4 }}>
          <Body dim>{col.match === 'any' ? 'Cars join when they match any of these rules:' : 'Cars join when they match all of these rules:'}</Body>
          {col.rules.map((r, i) => <Body key={i}>{`\u2022 ${describeRule(r)}`}</Body>)}
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {col.kind === 'manual' ? <Button label={adding ? 'Done Adding' : 'Add Or Remove Cars'} onPress={() => setAdding((v) => !v)} testID="toggle-adding" /> : null}
        <Button label={col.kind === 'auto' ? 'Edit Name And Rules' : 'Rename'} kind="secondary" onPress={() => nav.go({ name: 'collectionForm', editId: col.id })} />
      </View>

      {adding && col.kind === 'manual' ? (
        <Card style={{ gap: 8 }}>
          <Field label="Search Cars To Tick" value={q} onChangeText={setQ} placeholder="Name, make or series" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {candidates.slice(0, 60).map((c) => {
              const on = col.carIds.includes(c.id);
              return <Chip key={c.id} label={c.name} selected={on} onPress={() => saveCollection(toggleCar(col, c.id))} testID={`pick-${c.id}`} />;
            })}
          </View>
          {candidates.length > 60 ? <Body dim>Showing the first 60. Search to narrow it down.</Body> : null}
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {inside.map((c) => <Tile key={c.id} car={c} onPress={() => nav.go({ name: 'detail', id: c.id })} />)}
      </View>
      {!inside.length ? <Body dim>{col.kind === 'manual' ? 'No cars yet. Choose Add Or Remove Cars.' : 'No cars match these rules yet. New cars that match will appear here by themselves.'}</Body> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {confirm ? (
          <>
            <Button label="Yes, Delete This Collection" kind="danger" onPress={async () => { await deleteCollection(col.id); nav.back(); }} testID="confirm-delete-col" />
            <Button label="Keep It" kind="secondary" onPress={() => setConfirm(false)} />
          </>
        ) : <Button label="Delete Collection" kind="danger" onPress={() => setConfirm(true)} hint="Deleting a collection never deletes its cars" />}
      </View>
    </ScrollView>
  );
}
