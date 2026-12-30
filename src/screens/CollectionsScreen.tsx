import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Ring, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { collectionProgress, describeRule, newAuto } from '../lib/collections';
import { suggestCollections } from '../lib/suggestions';
import type { Nav } from '../nav';

export function CollectionsScreen({ nav }: { nav: Nav }) {
  const { cars, collections, prefs, dismissSuggestion, saveCollection } = useLibrary();
  const suggestions = useMemo(() => suggestCollections(cars, collections, prefs.dismissed), [cars, collections, prefs.dismissed]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Title>Collections</Title>
      <Body dim>Group cars your own way. A manual collection holds the cars you pick. An automatic one follows rules, so new cars join by themselves.</Body>
      <Button label="New Collection" onPress={() => nav.go({ name: 'collectionForm' })} testID="new-collection" />

      {suggestions.map((s) => (
        <Card key={s.key} style={{ gap: 8 }} >
          <View style={{ gap: 8 }}>
            <Body>{`You have ${s.count} cars that match: ${describeRule(s.rules[0])}.`}</Body>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button label={s.title} testID="suggestion-create" onPress={async () => { const c = newAuto(s.name, s.rules); await saveCollection(c); dismissSuggestion(s.key); nav.go({ name: 'collection', id: c.id }); }} />
              <Button label="No Thanks" kind="secondary" onPress={() => dismissSuggestion(s.key)} hint="You will not be asked about this again" />
            </View>
          </View>
        </Card>
      ))}

      {collections.length ? collections.map((c) => {
        const p = collectionProgress(c, cars);
        return (
          <Card key={c.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ring owned={p.owned} total={p.total} />
              <View style={{ flex: 1 }}>
                <Title level={2}>{c.name}</Title>
                <Body dim>{`${c.kind === 'auto' ? 'Automatic' : 'Manual'}, ${p.total} ${p.total === 1 ? 'car' : 'cars'}, ${p.owned} owned`}</Body>
              </View>
            </View>
            <Button label={`Open ${c.name}`} kind="secondary" onPress={() => nav.go({ name: 'collection', id: c.id })} style={{ marginTop: 10 }} />
          </Card>
        );
      }) : <Body dim>No collections yet. Make one, or open Library, tap Select Cars and choose some.</Body>}
    </ScrollView>
  );
}
