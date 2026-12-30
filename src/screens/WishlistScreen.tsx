import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { groupBySeries, shoppingListText } from '../lib/library';
import { shareText } from '../share';
import type { Nav } from '../nav';

export function WishlistScreen({ nav }: { nav: Nav }) {
  const { cars, upsert } = useLibrary();
  const [msg, setMsg] = useState('');
  const wish = cars.filter((c) => c.status === 'wishlist');
  const rows = useMemo(() => groupBySeries(cars).filter((r) => r.missing.some((m) => m.status !== 'wishlist')), [cars]);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Title>Wishlist</Title>
      <Button label="Share Shopping List" onPress={async () => setMsg((await shareText(shoppingListText(cars))) === 'copied' ? 'Copied to the clipboard.' : '')} hint="Shares the list as text before a store trip" />
      {msg ? <Body accessibilityLiveRegion="polite">{msg}</Body> : null}
      <Title level={2}>Want ({wish.length})</Title>
      {wish.length ? wish.map((c) => (
        <Card key={c.id} style={{ gap: 8 }}>
          <Body>{c.name}{c.toyNumber ? ` (${c.toyNumber})` : ''}</Body>
          <Body dim>{c.series || 'No Series'}</Body>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button label="Got It" onPress={() => upsert({ ...c, status: 'owned', quantity: 1 })} hint={`Mark ${c.name} as owned`} />
            <Button label="Open" kind="secondary" onPress={() => nav.go({ name: 'detail', id: c.id })} hint={`Open ${c.name}`} />
          </View>
        </Card>
      )) : <Body dim>Nothing on the wishlist yet. Open a car and choose Add To Wishlist.</Body>}
      <Title level={2}>Still Needed By Series</Title>
      {rows.length ? rows.map((r) => (
        <Card key={r.series}>
          <Body>{r.series} ({r.owned} of {r.total})</Body>
          {r.missing.filter((m) => m.status !== 'wishlist').map((m) => <Body key={m.id} dim>{`\u2022 ${m.name}${m.toyNumber ? ' (' + m.toyNumber + ')' : ''}`}</Body>)}
        </Card>
      )) : <Body dim>Every car in your library is owned or on the wishlist.</Body>}
    </ScrollView>
  );
}
