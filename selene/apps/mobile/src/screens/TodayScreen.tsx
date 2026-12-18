import React from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import {
  PHASE_BLURBS,
  PHASE_LABELS,
  daysWord,
  formatLong,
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
  { key: 'estrogen', label: 'Эстроген', color: PHASE_COLORS.follicular.bright },
  { key: 'progesterone', label: 'Прогестерон', color: PHASE_COLORS.luteal.bright },
  { key: 'lh', label: 'ЛГ', color: PHASE_COLORS.ovulation.bright },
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
          title={PHASE_LABELS[prediction.phase]}
          aside={`пройдено ${Math.round(prediction.phaseProgress * 100)}%`}
        />
        <Text style={styles.body}>{PHASE_BLURBS[prediction.phase]}</Text>
        <View style={{ gap: 12, marginTop: 6 }}>
          {HORMONES.map((h) => (
            <Meter key={h.key} label={h.label} value={prediction.hormones[h.key]} color={h.color} />
          ))}
        </View>
        <Text style={styles.footnote}>
          Уровни гормонов смоделированы по форме вашего прогнозируемого цикла, а не измерены.
        </Text>
      </Card>

      {upcoming.length ? (
        <Card delay={180}>
          <CardHead title="Что вероятно дальше" aside="ближайшие 5 дней" />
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
            Выучено по тому, когда эти симптомы появлялись в ваших прошлых циклах.
          </Text>
        </Card>
      ) : null}

      <Card delay={240}>
        <CardHead title="Фертильное окно" />
        {prediction.ovulationPassed && prediction.nextCycleFertileWindow ? (
          <Text style={styles.body}>
            Окно этого цикла уже прошло — овуляция, по оценке, была{' '}
            {formatLong(prediction.ovulation.date)}. Следующее ожидается примерно с{' '}
            {formatShort(prediction.nextCycleFertileWindow.start)} по{' '}
            {formatShort(prediction.nextCycleFertileWindow.end)}.
          </Text>
        ) : (
          <Text style={styles.body}>
            Вероятнее всего с {formatShort(prediction.fertileWindow.start)} по{' '}
            {formatShort(prediction.fertileWindow.end)}, пик около{' '}
            {formatLong(prediction.fertileWindow.peak)}. Овуляция ожидается{' '}
            {formatLong(prediction.ovulation.date)}.
          </Text>
        )}
        <Text style={styles.footnote}>
          Прогнозируемые окна — это оценка по вашей истории. Это не метод контрацепции, и такой прогноз
          не исключает беременность.
        </Text>
      </Card>

      <Card delay={300} style={{ borderColor: rgba(color.bright, 0.35) }}>
        <CardHead title="Сегодня" />
        <Text style={styles.body}>
          Модель точнее с каждым отмеченным днём. Даже одно касание помогает ей узнать ваш ритм.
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
          Отметить сегодня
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
          <Text style={[styles.eyebrow, { color: T.ink2, textShadowColor: '#000', textShadowRadius: 8 }]}>День цикла</Text>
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
            ? `Задержка ${daysWord(prediction.daysLate)}`
            : days === 0
              ? 'Менструация ожидается сегодня'
              : `Менструация ${relativeDays(prediction.today, prediction.nextPeriod.date)}`}
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(420)} style={styles.small}>
          {formatShort(prediction.nextPeriod.earliest)} – {formatShort(prediction.nextPeriod.latest)} ·{' '}
          {Math.round(prediction.nextPeriod.confidence * 100)}% уверенности
        </Animated.Text>
      </View>

  );
}
