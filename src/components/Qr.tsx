import React from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { labelPayload } from '../lib/label';

// QR on a white tile: scanners need dark on light, even in dark mode.
export function CarQr({ id, name, size = 140 }: { id: string; name: string; size?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`QR label for ${name}`} style={{ backgroundColor: '#fff', padding: 8, borderRadius: 8, alignSelf: 'flex-start' }}>
      <QRCode value={labelPayload(id)} size={size} backgroundColor="#fff" color="#000" ecl="M" />
    </View>
  );
}
