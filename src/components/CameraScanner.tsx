import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Body, Button } from './ui';
import { FONT, useTheme } from '../theme';

export const BARCODE_TYPES = ['qr', 'ean13', 'ean8', 'upc_a', 'upc_e', 'code128'] as const;

interface Props { onCode: (text: string) => void; frameTone?: 'green' | 'red' | 'amber' | 'none'; active: boolean }

// Camera stays open; every code goes to onCode. The same code is ignored for two seconds so a
// held-steady label does not fire over and over.
export function CameraScanner({ onCode, frameTone = 'none', active }: Props) {
  const t = useTheme();
  const [perm, ask] = useCameraPermissions();
  const last = useRef({ text: '', at: 0 });

  if (!perm) return <View style={{ height: 260 }} />;
  if (!perm.granted) {
    return (
      <View style={{ minHeight: 160, justifyContent: 'center', alignItems: 'flex-start', gap: 10, padding: 14, borderRadius: 16, backgroundColor: t.card, borderColor: t.line, borderWidth: 1 }}>
        <Body>The camera is off. Allow it to scan QR labels and barcodes, or search by hand below. Nothing leaves your phone.</Body>
        <Button label="Allow Camera" onPress={() => ask()} />
      </View>
    );
  }
  const colour = frameTone === 'none' ? t.accent : t.tone[frameTone];
  return (
    <View style={{ height: 260, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
      <CameraView
        style={{ flex: 1 }} facing="back" accessibilityLabel="Camera view for scanning labels"
        barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
        onBarcodeScanned={active ? ({ data }) => {
          const now = Date.now();
          if (data === last.current.text && now - last.current.at < 2000) return;
          last.current = { text: data, at: now };
          onCode(data);
        } : undefined}
      />
      <View pointerEvents="none" style={{ position: 'absolute', top: 30, bottom: 30, left: 40, right: 40, borderColor: colour, borderWidth: 4, borderRadius: 18 }} />
      <Text pointerEvents="none" style={{ position: 'absolute', bottom: 6, alignSelf: 'center', color: '#fff', fontFamily: FONT, fontSize: 13, textShadowColor: '#000', textShadowRadius: 4 }}>
        Point at a Pocket Fleet label or a barcode
      </Text>
    </View>
  );
}
