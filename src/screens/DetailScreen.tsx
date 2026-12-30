import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Title } from '../components/ui';
import { CarPhoto } from '../components/CarPhoto';
import { CarQr } from '../components/Qr';
import { useLibrary } from '../storage/LibraryContext';
import { CONDITIONS, LINES, VEHICLE_TYPES, isOwned, labelOf, markOwned, shopVerdict } from '../lib/library';
import { Chip } from '../components/ui';
import { collectionCars, toggleCar } from '../lib/collections';
import { labelPayload } from '../lib/label';
import type { Nav } from '../nav';
import { FONT, useTheme } from '../theme';
import { Text } from 'react-native';

const Row = ({ k, v }: { k: string; v: string }) => v ? <Body><Body dim>{k}: </Body>{v}</Body> : null;

export function DetailScreen({ id, nav }: { id: string; nav: Nav }) {
  const t = useTheme();
  const { cars, upsert, remove, collections, saveCollection } = useLibrary();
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
        <Row k="Colour" v={car.colour} />
        <Row k="Make" v={car.make} />
        <Row k="Model" v={car.model} />
        <Row k="Model Year" v={car.modelYear} />
        <Row k="Series" v={car.series} />
        <Row k="Release Year" v={car.year} />
        <Row k="Line" v={labelOf(LINES, car.line)} />
        <Row k="Vehicle Type" v={labelOf(VEHICLE_TYPES, car.vehicleType)} />
        <Row k="Condition" v={labelOf(CONDITIONS, car.condition)} />
        <Row k="Date Acquired" v={car.dateAcquired} />
        <Row k="Price Paid" v={car.price} />
        <Row k="Tags" v={car.tags.join(', ')} />
        <Row k="Toy Number" v={car.toyNumber} />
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
        <Title level={2}>Collections</Title>
        {collections.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {collections.map((c) => {
              const inIt = collectionCars(c, [car]).length > 0;
              return c.kind === 'manual'
                ? <Chip key={c.id} label={c.name} selected={inIt} onPress={() => saveCollection(toggleCar(c, car.id))} testID={`col-${c.name}`} />
                : <Chip key={c.id} label={`${c.name}${inIt ? ' (Automatic)' : ''}`} selected={inIt} onPress={() => nav.go({ name: 'collection', id: c.id })} />;
            })}
          </View>
        ) : <Body dim>No collections yet. Make one on the Collections tab.</Body>}
        <Body dim>Tap a collection to add or remove this car. Automatic collections add cars by their rules.</Body>
      </Card>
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
