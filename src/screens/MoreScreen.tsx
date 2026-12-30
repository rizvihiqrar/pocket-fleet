import React from 'react';
import { ScrollView } from 'react-native';
import { Body, Button, Title } from '../components/ui';
import { CATALOGUE_NOTE } from '../data/starterCars';
import type { Nav } from '../nav';

export function MoreScreen({ nav }: { nav: Nav }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Title>More</Title>
      <Button label="Stats" kind="secondary" onPress={() => nav.go({ name: 'stats' })} />
      <Button label="Labels" kind="secondary" onPress={() => nav.go({ name: 'labels' })} />
      <Button label="Backup" kind="secondary" onPress={() => nav.go({ name: 'backup' })} />
      <Title level={2}>About</Title>
      <Body dim>{CATALOGUE_NOTE}</Body>
      <Body dim>Works with Hot Wheels, Matchbox and other 1:64 die-cast brands. Not affiliated with Mattel; Hot Wheels is a trademark of its owner. Everything you add stays on this device. Reading text from a card (OCR) is not in this version.</Body>
    </ScrollView>
  );
}
