import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { getPhoto } from '../storage/store';
import { useLibrary } from '../storage/LibraryContext';
import { useTheme } from '../theme';

export function CarPhoto({ id, name, size, wide, decorative }: { id: string; name: string; size?: number; wide?: boolean; decorative?: boolean }) {
  const t = useTheme();
  const { photoVersion } = useLibrary();
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => { let on = true; getPhoto(id).then((u) => on && setUri(u)); return () => { on = false; }; }, [id, photoVersion]);
  const box = { width: wide ? '100%' as const : size, aspectRatio: wide ? 4 / 3 : 1, borderRadius: 10, backgroundColor: t.line, overflow: 'hidden' as const, alignItems: 'center' as const, justifyContent: 'center' as const };
  return uri ? (
    <View style={box}><Image source={{ uri }} accessibilityLabel={decorative ? undefined : `Photo of ${name}`} accessibilityElementsHidden={decorative} importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'} aria-hidden={decorative} style={{ width: '100%', height: '100%' }} resizeMode="cover" /></View>
  ) : (
    <View style={box} accessibilityLabel={decorative ? undefined : `No photo yet for ${name}`} accessible={!decorative} aria-hidden={decorative}>
      <Svg width="55%" height="55%" viewBox="0 0 64 32" accessibilityElementsHidden>
        <Path d="M4 22 L10 12 Q12 8 18 8 L40 8 Q46 8 50 13 L58 18 Q62 20 62 24 L62 25 L4 25 Z" fill={t.sub} opacity={0.55} />
        <Circle cx="18" cy="25" r="5" fill={t.sub} />
        <Circle cx="48" cy="25" r="5" fill={t.sub} />
      </Svg>
    </View>
  );
}
