import React from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import {
  PHASE_BLURBS,
  PHASE_COLORS,
  SYMPTOM_BY_ID,
  diffDays,
  formatShort,
  relativeDays,
  rgba,
  type Prediction,
} from '@selene/core';
import { Card, CardHead, Meter, T, styles } from '../ui';
import { CycleRing, PhasePill } from '../CycleRing';

const HORMONES = [
  { key: 'estrogen', label: 'Estrogen', color: PHASE_COLORS.follicular.bright },
  { key: 'progesterone', label: 'Progesterone', color: PHASE_COLORS.luteal.bright },
  { key: 'lh', label: 'LH', color: PHASE_COLORS.ovulation.bright },
] as const;

export function TodayScreen({
  prediction,
  onLog,
  showHero = true,
}: {
  prediction: Prediction;
  onLog: () => void;
  showHero?: boolean;
}) {
  const color = PHASE_COLORS[prediction.phase];

  const upcoming = Object.entries(prediction.symptomForecast)
    .map(([id, forecast]) => {
      const soon = forecast.slice(0, 5);
      const peak = soon.reduce((best, d) => (d.probability > best.probability ? d : best), soon[0]);
      return { id, peak };
    })
    .filter((s) => s.peak && s.peak.probability > 0.3)
    .sort((a, b) => b.peak.probability - a.peak.probability)
    .slice(0, 5);

  return (
    <View style={{ gap: 18 }}>
      {showHero ? <Hero prediction={prediction} /> : null}

      <Card delay={120}>
        <CardHead
          title={PHASE_COLORS[prediction.phase].label}
          aside={`${Math.round(prediction.phaseProgress * 100)}% through`}
        />
        <Text style={styles.body}>{PHASE_BLURBS[prediction.phase]}</Text>
        <View style={{ gap: 12, marginTop: 6 }}>
          {HORMONES.map((h) => (
            <Meter key={h.key} label={h.label} value={prediction.hormones[h.key]} color={h.color} />
          ))}
        </View>
        <Text style={styles.footnote}>
          Hormone levels are modelled from the shape of your predicted cycle, not measured.
        </Text>
      </Card>

      {upcoming.length ? (
        <Card delay={180}>
          <CardHead title="What's likely next" aside="next 5 days" />
          <View style={{ gap: 12 }}>
            {upcoming.map((s) => {
              const def = SYMPTOM_BY_ID[s.id];
              return (
                <View key={s.id} style={[styles.row, styles.between]}>
                  <View style={styles.row}>
                    <Text style={{ fontFamily: T.mono, color: color.bright }}>{def?.icon ?? '•'}</Text>
                    <Text style={{ fontSize: 14, color: T.ink }}>{def?.label ?? s.id}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.small}>{formatShort(s.peak.date)}</Text>
                    <Text style={[styles.num, { fontSize: 13, width: 40, textAlign: 'right' }]}>
                      {Math.round(s.peak.probability * 100)}%
                    </Text>
                    <View style={{ width: 48, height: 4, borderRadius: 3, backgroundColor: T.surface3 }}>
                      <View
                        style={{
                          width: `${s.peak.probability * 100}%`,
                          height: '100%',
                          borderRadius: 3,
                          backgroundColor: color.bright,
                        }}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
          <Text style={styles.footnote}>
            Learned from when these showed up in your own past cycles.
          </Text>
        </Card>
      ) : null}

      <Card delay={240}>
        <CardHead title="Fertile window" />
        {prediction.ovulationPassed && prediction.nextCycleFertileWindow ? (
          <Text style={styles.body}>
            This cycle's window has passed — ovulation was estimated for{' '}
            {formatShort(prediction.ovulation.date)}. The next one is expected around{' '}
            {formatShort(prediction.nextCycleFertileWindow.start)} to{' '}
            {formatShort(prediction.nextCycleFertileWindow.end)}.
          </Text>
        ) : (
          <Text style={styles.body}>
            Most likely {formatShort(prediction.fertileWindow.start)} to{' '}
            {formatShort(prediction.fertileWindow.end)}, peaking around{' '}
            {formatShort(prediction.fertileWindow.peak)}. Ovulation is estimated for{' '}
            {formatShort(prediction.ovulation.date)}.
          </Text>
        )}
        <Text style={styles.footnote}>
          Predicted windows are estimates from your history. They are not a contraceptive method and cannot
          rule out pregnancy.
        </Text>
      </Card>

      <Card delay={300} style={{ borderColor: rgba(color.bright, 0.35) }}>
        <CardHead title="Today" />
        <Text style={styles.body}>
          The model sharpens with every day you record. Even one tap feeds the timing it learns.
        </Text>
        <Text
          accessibilityRole="button"
          onPress={onLog}
          style={{
            marginTop: 4,
            paddingVertical: 13,
            borderRadius: 14,
            textAlign: 'center',
            backgroundColor: T.accent,
            color: '#0A0B12',
            fontWeight: '700',
            fontSize: 14,
            overflow: 'hidden',
          }}
        >
          Log today
        </Text>
      </Card>
    </View>
  );
}

/** Cycle ring + headline. Shown at the top of Today on iPhone, and pinned in
 *  the side pane on iPad so it stays visible whichever tab is open. */
export function Hero({ prediction, size = 280 }: { prediction: Prediction; size?: number }) {
  const days = diffDays(prediction.today, prediction.nextPeriod.date);
  return (
      <View style={{ alignItems: 'center', paddingTop: 26, gap: 6 }}>
        <CycleRing prediction={prediction} size={size}>
          <Text style={[styles.eyebrow, { color: T.ink2, textShadowColor: '#000', textShadowRadius: 8 }]}>Cycle day</Text>
          <Text
            style={{
              fontFamily: T.mono,
              fontSize: 78,
              lineHeight: 84,
              fontWeight: '300',
              color: T.ink,
              letterSpacing: -4,
            }}
          >
            {prediction.cycleDay ?? 1}
          </Text>
          <PhasePill phase={prediction.phase} />
        </CycleRing>

        <Animated.Text entering={FadeInDown.delay(320)} style={[styles.h1, { textAlign: 'center', marginTop: 14 }]}>
          {prediction.daysLate > 0
            ? `Period ${prediction.daysLate} day${prediction.daysLate === 1 ? '' : 's'} late`
            : days === 0
              ? 'Period expected today'
              : `Period ${relativeDays(prediction.today, prediction.nextPeriod.date)}`}
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(420)} style={styles.small}>
          {formatShort(prediction.nextPeriod.earliest)} – {formatShort(prediction.nextPeriod.latest)} ·{' '}
          {Math.round(prediction.nextPeriod.confidence * 100)}% confidence
        </Animated.Text>
      </View>

  );
}
