import React, { useCallback, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { LibraryProvider } from './src/storage/LibraryContext';
import { FONT, MIN_TARGET, useTheme } from './src/theme';
import type { Nav, Route, Tab } from './src/nav';
import { ScanScreen } from './src/screens/ScanScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { WishlistScreen } from './src/screens/WishlistScreen';
import { CollectionsScreen } from './src/screens/CollectionsScreen';
import { CollectionDetailScreen } from './src/screens/CollectionDetailScreen';
import { CollectionFormScreen } from './src/screens/CollectionFormScreen';
import { MoreScreen } from './src/screens/MoreScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { AddScreen } from './src/screens/AddScreen';
import { LabelsScreen } from './src/screens/LabelsScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { BackupScreen } from './src/screens/BackupScreen';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'scan', label: 'Scan', icon: '\u25A3' },
  { key: 'library', label: 'Library', icon: '\u25A6' },
  { key: 'collections', label: 'Collections', icon: '\u25A4' },
  { key: 'wishlist', label: 'Wishlist', icon: '\u2605' },
  { key: 'more', label: 'More', icon: '\u2630' },
];

function Shell() {
  const t = useTheme();
  const [tab, setTab] = useState<Tab>('library');
  const [stack, setStack] = useState<Route[]>([]);
  const nav: Nav = {
    go: useCallback((r: Route) => setStack((s) => [...s, r]), []),
    back: useCallback(() => setStack((s) => s.slice(0, -1)), []),
    tab: useCallback((k: Tab) => { setStack([]); setTab(k); }, []),
  };
  const route = stack[stack.length - 1];

  let body: React.ReactNode;
  if (route) {
    switch (route.name) {
      case 'detail': body = <DetailScreen key={route.id} id={route.id} nav={nav} />; break;
      case 'add': body = <AddScreen nav={nav} initial={route.initial} editId={route.editId} />; break;
      case 'labels': body = <LabelsScreen nav={nav} by={route.by} value={route.value} />; break;
      case 'collection': body = <CollectionDetailScreen key={route.id} id={route.id} nav={nav} />; break;
      case 'collectionForm': body = <CollectionFormScreen nav={nav} editId={route.editId} preset={route.preset} />; break;
      case 'stats': body = <StatsScreen nav={nav} />; break;
      case 'backup': body = <BackupScreen nav={nav} />; break;
      default: body = null;
    }
  } else {
    body = tab === 'scan' ? <ScanScreen nav={nav} /> : tab === 'library' ? <LibraryScreen nav={nav} /> : tab === 'collections' ? <CollectionsScreen nav={nav} /> : tab === 'wishlist' ? <WishlistScreen nav={nav} /> : <MoreScreen nav={nav} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' }} role="main">{body}</View>
      <View role="navigation" accessibilityLabel="Main" style={{ borderTopColor: t.line, borderTopWidth: 1, backgroundColor: t.card }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
        {TABS.map((x) => {
          const on = !route && tab === x.key;
          return (
            <Pressable key={x.key} accessibilityRole="tab" accessibilityLabel={x.label} accessibilityState={{ selected: on }} onPress={() => nav.tab(x.key)}
              style={{ flex: 1, minHeight: 56, minWidth: MIN_TARGET, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: on ? t.accent : t.sub, fontSize: 20, fontFamily: FONT }} accessibilityElementsHidden importantForAccessibility="no">{x.icon}</Text>
              <Text style={{ color: on ? t.accent : t.sub, fontSize: 12, fontWeight: '600', fontFamily: FONT }}>{x.label}</Text>
            </Pressable>
          );
        })}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [loaded] = useFonts(Platform.OS === 'web' ? { Roboto: Roboto_400Regular } : {});
  if (Platform.OS === 'web' && !loaded) return null;
  return (
    <SafeAreaProvider>
      <LibraryProvider>
        <Shell />
      </LibraryProvider>
    </SafeAreaProvider>
  );
}
