import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

/**
 * Native counterparts to the web app's primitives, using the same tokens.
 *
 * Kept as a small hand-rolled set rather than a UI kit: the whole visual
 * identity is five phase colours and a monospace instrument voice, and a
 * component library would fight that more than it would help.
 */

export const T = {
  ground: '#07080F',
  surface: 'rgba(21,24,39,0.78)',
  surface2: '#151827',
  surface3: '#1C2033',
  hairline: '#232739',
  ink: '#EEF0F8',
  ink2: '#A7ADC6',
  ink3: '#6D7391',
  ink4: '#464B63',
  accent: '#8B7BFF',
  notice: '#FFCF6B',
  attention: '#FF8A6B',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) as string,
};

export const styles = StyleSheet.create({
  card: {
    backgroundColor: T.surface,
    borderColor: T.hairline,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: 24,
    padding: 18,
    gap: 12,
  },
  eyebrow: {
    fontFamily: T.mono,
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: T.ink3,
  },
  h1: { fontSize: 30, lineHeight: 33, letterSpacing: -1, fontWeight: '700', color: T.ink },
  h2: { fontSize: 19, letterSpacing: -0.35, fontWeight: '600', color: T.ink },
  body: { fontSize: 14.5, lineHeight: 22, color: T.ink2 },
  small: { fontSize: 12.5, lineHeight: 18, color: T.ink3 },
  footnote: { fontSize: 11.5, lineHeight: 17, color: T.ink4 },
  num: { fontFamily: T.mono, color: T.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { justifyContent: 'space-between' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: T.hairline,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  chipText: { fontSize: 13, color: T.ink2 },
});

export function Card({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(420)} style={[styles.card, style]}>
      {children}
    </Animated.View>
  );
}

export function CardHead({ title, aside }: { title: string; aside?: string }) {
  return (
    <View style={[styles.row, styles.between]}>
      <Text style={styles.h2}>{title}</Text>
      {aside ? <Text style={styles.small}>{aside}</Text> : null}
    </View>
  );
}

export function Chip({
  label,
  icon,
  active,
  color,
  badge,
  onPress,
}: {
  label: string;
  icon?: string;
  active?: boolean;
  color: string;
  badge?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && { borderColor: color, backgroundColor: color + '2E' },
        pressed && { opacity: 0.7, transform: [{ scale: 0.97 }] },
      ]}
    >
      {icon ? <Text style={{ fontFamily: T.mono, fontSize: 13, color: active ? color : T.ink3 }}>{icon}</Text> : null}
      <Text style={[styles.chipText, active && { color: T.ink }]}>{label}</Text>
      {badge ? (
        <Text
          style={{
            fontFamily: T.mono,
            fontSize: 10,
            color: T.ink,
            backgroundColor: color + '44',
            paddingHorizontal: 5,
            paddingVertical: 2,
            borderRadius: 5,
            overflow: 'hidden',
          }}
        >
          {badge}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function Stat({ label, value, unit, tone }: { label: string; value: string | number; unit?: string; tone?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: '46%', gap: 4, paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Text style={[styles.num, { fontSize: 20, color: tone ?? T.ink }]}>{value}</Text>
        {unit ? <Text style={{ fontSize: 11, color: T.ink3, marginLeft: 3, marginBottom: 2 }}>{unit}</Text> : null}
      </View>
      <Text style={[styles.eyebrow, { fontSize: 9.5 }]}>{label}</Text>
    </View>
  );
}

export function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ gap: 5 }}>
      <View style={[styles.row, styles.between]}>
        <Text style={styles.eyebrow}>{label}</Text>
        <Text style={{ fontFamily: T.mono, fontSize: 11, color: T.ink3 }}>{Math.round(value * 100)}%</Text>
      </View>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: T.surface3, overflow: 'hidden' }}>
        <View
          style={{
            height: '100%',
            width: `${Math.max(1.5, Math.min(100, value * 100))}%`,
            backgroundColor: color,
            borderRadius: 3,
          }}
        />
      </View>
    </View>
  );
}
