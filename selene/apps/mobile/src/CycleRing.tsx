import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { PHASE_COLORS, diffDays, rgba, type Phase, type Prediction } from '@selene/core';
import { T } from './ui';

interface Segment {
  from: number;
  to: number;
  key: Phase;
}

/** Split the predicted cycle into its coloured phases. Mirrors the web build. */
export function phaseSegments(prediction: Prediction) {
  const length = Math.max(
    diffDays(prediction.today, prediction.nextPeriod.date) + (prediction.cycleDay ?? 1),
    16,
  );
  const bleed = Math.max(2, Math.round(prediction.stats.meanBleedDays));
  const ovDay = Math.min(
    Math.max(diffDays(prediction.today, prediction.ovulation.date) + (prediction.cycleDay ?? 1), 6),
    length - 5,
  );

  const segments = ([
    { from: 1, to: bleed + 1, key: 'menstrual' },
    { from: bleed + 1, to: Math.max(ovDay - 5, bleed + 1), key: 'follicular' },
    { from: Math.max(ovDay - 5, bleed + 1), to: ovDay, key: 'fertile' },
    { from: ovDay, to: ovDay + 1, key: 'ovulation' },
    { from: ovDay + 1, to: length + 1, key: 'luteal' },
  ] as Segment[]).filter((s) => s.to > s.from);

  return { segments, length, ovDay };
}

export function CycleRing({
  prediction,
  size = 280,
  children,
}: {
  prediction: Prediction;
  size?: number;
  children?: React.ReactNode;
}) {
  const { segments, length } = useMemo(() => phaseSegments(prediction), [prediction]);

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;
  const stroke = size * 0.035;

  const angleFor = (day: number) => ((day - 1) / length) * Math.PI * 2 - Math.PI / 2;
  const point = (day: number, radius = r): [number, number] => [
    cx + Math.cos(angleFor(day)) * radius,
    cy + Math.sin(angleFor(day)) * radius,
  ];
  const arcPath = (from: number, to: number, radius = r) => {
    const [x0, y0] = point(from, radius);
    const [x1, y1] = point(to, radius);
    const large = (to - from) / length > 0.5 ? 1 : 0;
    return `M ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1}`;
  };

  const cycleDay = prediction.cycleDay ?? 1;
  const [tx, ty] = point(cycleDay);
  const bandFrom = cycleDay + diffDays(prediction.today, prediction.nextPeriod.earliest);
  const bandTo = Math.min(cycleDay + diffDays(prediction.today, prediction.nextPeriod.latest), length + 1);
  const phaseColor = PHASE_COLORS[prediction.phase].bright;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="band" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={PHASE_COLORS.menstrual.bright} stopOpacity={0} />
            <Stop offset="50%" stopColor={PHASE_COLORS.menstrual.bright} stopOpacity={0.85} />
            <Stop offset="100%" stopColor={PHASE_COLORS.menstrual.bright} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        <Circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />

        {segments.map((s) => (
          <Path
            key={`${s.key}-${s.from}`}
            d={arcPath(s.from, s.to)}
            fill="none"
            stroke={PHASE_COLORS[s.key].bright}
            strokeWidth={stroke}
            opacity={0.5}
          />
        ))}

        <Path
          d={arcPath(1, Math.max(cycleDay, 1.01), r - stroke * 0.92)}
          fill="none"
          stroke={phaseColor}
          strokeWidth={stroke * 0.34}
          strokeLinecap="round"
        />

        {bandTo > bandFrom ? (
          <Path
            d={arcPath(bandFrom, bandTo, r + stroke * 0.95)}
            fill="none"
            stroke="url(#band)"
            strokeWidth={stroke * 0.5}
            strokeLinecap="round"
          />
        ) : null}

        <Circle cx={tx} cy={ty} r={size * 0.036} fill={T.ground} opacity={0.9} />
        <Circle cx={tx} cy={ty} r={size * 0.024} fill="#fff" />
        <Circle cx={tx} cy={ty} r={size * 0.024} fill={phaseColor} opacity={0.55} />
      </Svg>
      <View style={{ alignItems: 'center' }}>{children}</View>
    </View>
  );
}

export function PhasePill({ phase }: { phase: Phase }) {
  const c = PHASE_COLORS[phase];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        paddingVertical: 5,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: rgba(c.bright, 0.4),
        backgroundColor: rgba(c.bright, 0.12),
      }}
    >
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.bright }} />
      <Text
        style={{
          fontFamily: T.mono,
          fontSize: 10.5,
          letterSpacing: 1.4,
          textTransform: 'uppercase',
          color: c.bright,
        }}
      >
        {c.label}
      </Text>
    </View>
  );
}
