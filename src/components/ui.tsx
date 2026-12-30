import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextProps, type StyleProp, type TextStyle, type ViewStyle, type TextInputProps } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { FONT, MIN_TARGET, useTheme } from '../theme';

export function Title({ children, level = 1 }: { children: React.ReactNode; level?: 1 | 2 }) {
  const t = useTheme();
  return (
    <Text accessibilityRole="header" aria-level={level} style={{ fontFamily: FONT, color: t.text, fontSize: level === 1 ? 26 : 18, fontWeight: '700', marginBottom: 8 }}>
      {children}
    </Text>
  );
}

export function Body({ children, style, dim, ...rest }: TextProps & { children: React.ReactNode; style?: StyleProp<TextStyle>; dim?: boolean }) {
  const t = useTheme();
  return <Text {...rest} style={[{ fontFamily: FONT, color: dim ? t.sub : t.text, fontSize: 15, lineHeight: 21 }, style]}>{children}</Text>;
}

interface BtnProps { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; disabled?: boolean; hint?: string; testID?: string; style?: StyleProp<ViewStyle> }
export function Button({ label, onPress, kind = 'primary', disabled, hint, testID, style }: BtnProps) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.accent : 'transparent';
  const fg = kind === 'primary' ? t.onAccent : kind === 'danger' ? t.tone.red : t.text;
  const border = kind === 'primary' ? t.accent : kind === 'danger' ? t.tone.red : t.line;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled: !!disabled }}
      testID={testID} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      <Text style={{ fontFamily: FONT, color: fg, fontWeight: '600', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, testID }: { label: string; selected?: boolean; onPress: () => void; testID?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected }} testID={testID} onPress={onPress}
      style={[s.chip, { borderColor: selected ? t.accent : t.line, backgroundColor: selected ? t.accent : t.card }]}
    >
      <Text style={{ fontFamily: FONT, color: selected ? t.onAccent : t.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.card, borderColor: t.line, borderWidth: StyleSheet.hairlineWidth * 2, borderRadius: 14, padding: 14 }, style]}>{children}</View>;
}

export function Field({ label, ...rest }: { label: string } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontFamily: FONT, color: t.sub, fontSize: 13, fontWeight: '600', marginBottom: 4 }}>{label}</Text>
      <TextInput
        accessibilityLabel={label} placeholderTextColor={t.sub}
        style={{ fontFamily: FONT, color: t.text, backgroundColor: t.card, borderColor: t.line, borderWidth: 1, borderRadius: 10, minHeight: MIN_TARGET, paddingHorizontal: 12, fontSize: 16 }}
        {...rest}
      />
    </View>
  );
}

// Completion ring: '32 of 250'. The number is also written out, so the ring is never the only signal.
export function Ring({ owned, total, size = 44 }: { owned: number; total: number; size?: number }) {
  const t = useTheme();
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const frac = total ? owned / total : 0;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${owned} of ${total} owned`} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.line} strokeWidth={5} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={frac >= 1 ? t.tone.green : t.accent} strokeWidth={5} fill="none" strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
    </View>
  );
}

export const s = StyleSheet.create({
  btn: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
});
