import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Title } from '../components/ui';
import { CarPhoto } from '../components/CarPhoto';
import { CarQr } from '../components/Qr';
import { useLibrary } from '../storage/LibraryContext';
import { isOwned, markOwned, shopVerdict } from '../lib/library';
import { labelPayload } from '../lib/label';
import type { Nav } from '../nav';
import { FONT, useTheme } from '../theme';
import { Text } from 'react-native';

const Row = ({ k, v }: { k: string; v: string }) => v ? <Body><Body dim>{k}: </Body>{v}</Body> : null;

export function DetailScreen({ id, nav }: { id: string; nav: Nav }) {
  const t = useTheme();
  const { cars, upsert, remove } = useLibrary();
  const car = cars.find((c) => c.id === id);
  const [confirm, setConfirm] = useState(false);
  if (!car) return <ScrollView contentContainerStyle={{ padding: 16 }}><Title>Car Not Found</Title><Button label="Back" onPress={nav.back} /></ScrollView>;
  const v = shopVerdict(car);
  const owned = isOwned(car);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Button label="Back" kind="secondary" onPress={nav.back} style={{ alignSelf: 'flex-start' }} />
      <CarPhoto id={car.id} name={car.name} wide />
      <View>
        <Title>{car.name}</Title>
        <Text style={{ fontFamily: FONT, color: t.tone[v.tone], fontWeight: '700', fontSize: 16 }} testID="detail-status">{v.icon} {owned ? `Owned x${car.quantity}` : car.status === 'wishlist' ? 'On Wishlist' : 'Not Owned'}</Text>
      </View>
      <Card style={{ gap: 4 }}>
        <Row k="Series" v={car.series} />
        <Row k="Year" v={car.year} />
        <Row k="Toy Number" v={car.toyNumber} />
        <Row k="Colour" v={car.colour} />
        <Row k="Barcode" v={car.barcode} />
        <Row k="Treasure Hunt" v={car.treasureHunt === 'th' ? 'TH' : car.treasureHunt === 'sth' ? 'Super TH (STH)' : ''} />
        <Row k="Notes" v={car.notes} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label={owned ? 'Add Another Copy' : 'Mark As Owned'} onPress={() => upsert(markOwned(car))} />
        {owned ? <Button label="Remove One Copy" kind="secondary" onPress={() => upsert(car.quantity > 1 ? { ...car, quantity: car.quantity - 1 } : { ...car, status: 'none', quantity: 0 })} /> : null}
        {car.status !== 'wishlist' && !owned ? <Button label="Add To Wishlist" kind="secondary" onPress={() => upsert({ ...car, status: 'wishlist' })} /> : null}
        {car.status === 'wishlist' ? <Button label="Remove From Wishlist" kind="secondary" onPress={() => upsert({ ...car, status: 'none' })} /> : null}
      </View>
      <Card style={{ gap: 8 }}>
        <Title level={2}>QR Label</Title>
        <CarQr id={car.id} name={car.name} />
        <Body dim>{labelPayload(car.id)}</Body>
        <Body dim>The id never changes, so a printed label still works after you export and import your library.</Body>
        <Button label="Print Or Share Label" kind="secondary" onPress={() => nav.go({ name: 'labels', by: 'car', value: car.id })} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Edit" kind="secondary" onPress={() => nav.go({ name: 'add', editId: car.id })} />
        {confirm ? (
          <>
            <Button label="Yes, Delete This Car" kind="danger" onPress={async () => { await remove(car.id); nav.back(); }} />
            <Button label="Keep It" kind="secondary" onPress={() => setConfirm(false)} />
          </>
        ) : <Button label="Delete" kind="danger" onPress={() => setConfirm(true)} />}
      </View>
    </ScrollView>
  );
}
