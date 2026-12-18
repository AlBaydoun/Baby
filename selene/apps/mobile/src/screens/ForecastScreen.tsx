import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  CATEGORY_COLORS,
  PHASE_COLORS,
  SYMPTOM_BY_ID,
  addDays,
  diffDays,
  WEEKDAYS_SHORT,
  formatLong,
  formatShort,
  rgba,
  weekday,
  type Prediction,
} from '@selene/core';
import { Card, CardHead, T, styles } from '../ui';

/**
 * The forecast board, native edition. Every cell is a marginal probability
 * (the symptom model convolved with the next-period posterior), so the bands
 * blur exactly as much as the uncertainty demands.
 */
export function ForecastScreen({ prediction }: { prediction: Prediction }) {
  const [days, setDays] = useState<30 | 60>(30);

  const rows = useMemo(
    () =>
      Object.entries(prediction.symptomForecast)
        .map(([id, forecast]) => {
          const slice = forecast.slice(0, days);
          return { id, slice, peak: slice.reduce((m, d) => Math.max(m, d.probability), 0) };
        })
        .filter((r) => r.peak > 0.16)
        .sort((a, b) => b.peak - a.peak)
        .slice(0, 12),
    [prediction.symptomForecast, days],
  );

  const periodStart = diffDays(prediction.today, prediction.nextPeriod.date);
  const periodEnd = diffDays(prediction.today, prediction.nextPeriodEnd);
  const fertileStart = diffDays(prediction.today, prediction.fertileWindow.start);
  const fertileEnd = diffDays(prediction.today, prediction.fertileWindow.end);
  const showFertile = fertileEnd >= 0 && fertileStart < days;
  const col = 100 / days;

  if (!rows.length) {
    return (
      <View style={{ paddingTop: 8 }}>
        <Card>
          <CardHead title="Пока нечего прогнозировать" />
          <Text style={styles.body}>
            Когда симптом появится в паре циклов, модель узнает, в какой части цикла он живёт, и
            спроецирует его вперёд. Отмечайте самочувствие несколько недель — и здесь появится прогноз.
          </Text>
        </Card>
      </View>
    );
  }

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <View style={[styles.row, styles.between]}>
          <View>
            <Text style={styles.h2}>Прогноз симптомов</Text>
            <Text style={[styles.small, { marginTop: 2 }]}>С {formatLong(prediction.today)}</Text>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            {([30, 60] as const).map((d) => (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: days === d }}
                onPress={() => setDays(d)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 11,
                  borderRadius: 9,
                  backgroundColor: days === d ? 'rgba(255,255,255,0.1)' : 'transparent',
                }}
              >
                <Text style={[styles.eyebrow, { color: days === d ? T.ink : T.ink3 }]}>{d} дней</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ height: 10, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.03)', overflow: 'hidden' }}>
          {showFertile ? (
            <View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${Math.max(fertileStart, 0) * col}%`,
                width: `${(Math.min(fertileEnd, days - 1) - Math.max(fertileStart, 0) + 1) * col}%`,
                backgroundColor: rgba(PHASE_COLORS.fertile.bright, 0.55),
              }}
            />
          ) : null}
          {periodStart < days ? (
            <View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${Math.max(periodStart, 0) * col}%`,
                width: `${(Math.min(periodEnd, days - 1) - Math.max(periodStart, 0) + 1) * col}%`,
                backgroundColor: PHASE_COLORS.menstrual.bright,
              }}
            />
          ) : null}
        </View>

        <View style={{ gap: 10 }}>
          {rows.map((row) => {
            const def = SYMPTOM_BY_ID[row.id];
            const tone = CATEGORY_COLORS[def?.category ?? 'other'] ?? PHASE_COLORS.luteal.bright;
            return (
              <View key={row.id} style={{ gap: 4 }}>
                <View style={[styles.row, styles.between]}>
                  <View style={[styles.row, { gap: 7 }]}>
                    <Text style={{ fontFamily: T.mono, fontSize: 11, color: tone }}>{def?.icon ?? '•'}</Text>
                    <Text style={{ fontSize: 12.5, color: T.ink2 }}>{def?.label ?? row.id}</Text>
                  </View>
                  <Text style={{ fontFamily: T.mono, fontSize: 10.5, color: T.ink4 }}>
                    пик {Math.round(row.peak * 100)}%
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 1, height: 16, borderRadius: 4, overflow: 'hidden' }}>
                  {row.slice.map((d) => (
                    <View
                      key={d.date}
                      style={{
                        flex: 1,
                        backgroundColor:
                          d.probability > 0.05
                            ? rgba(tone, Math.min(1, 0.04 + Math.pow(d.probability, 1.7) * 1.5))
                            : 'rgba(255,255,255,0.02)',
                      }}
                    />
                  ))}
                </View>
              </View>
            );
          })}
        </View>

        <Text style={styles.footnote}>
          Каждая клетка — шанс, что симптом появится в этот день, усреднённый по всем возможным датам
          начала следующей менструации. Где модель не уверена, полосы размываются.
        </Text>
      </Card>

      <Card>
        <CardHead title="Ближайшие 14 дней" />
        <View style={{ gap: 2 }}>
          {Array.from({ length: 14 }, (_, i) => {
            const date = addDays(prediction.today, i);
            const top = rows
              .map((r) => ({ id: r.id, p: r.slice[i]?.probability ?? 0 }))
              .filter((r) => r.p > 0.34)
              .sort((a, b) => b.p - a.p)
              .slice(0, 3);
            const isPeriod = i >= periodStart && i <= periodEnd;
            const isFertile = i >= fertileStart && i <= fertileEnd;
            const dayName = WEEKDAYS_SHORT[weekday(date)];
            return (
              <View
                key={date}
                style={[
                  styles.row,
                  {
                    paddingVertical: 8,
                    paddingHorizontal: 10,
                    borderRadius: 10,
                    backgroundColor: isPeriod
                      ? rgba(PHASE_COLORS.menstrual.bright, 0.12)
                      : isFertile
                        ? rgba(PHASE_COLORS.fertile.bright, 0.09)
                        : 'transparent',
                  },
                ]}
              >
                <Text style={{ fontFamily: T.mono, fontSize: 11, color: T.ink3, width: 62 }}>
                  {dayName} {formatShort(date).split(' ')[1]}
                </Text>
                <Text style={{ flex: 1, fontSize: 12.5, color: isPeriod ? PHASE_COLORS.menstrual.bright : top.length ? T.ink2 : T.ink4 }}>
                  {isPeriod
                    ? 'Ожидается менструация'
                    : top.length
                      ? top.map((t) => SYMPTOM_BY_ID[t.id]?.label ?? t.id).join(' · ')
                      : 'спокойно'}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
    </View>
  );
}
