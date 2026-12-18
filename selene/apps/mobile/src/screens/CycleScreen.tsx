import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  FLOW_COLORS,
  Flow,
  PHASE_COLORS,
  addDays,
  addMonths,
  daysInMonth,
  monthName,
  rgba,
  startOfMonth,
  weekday,
  type DayLog,
  type ISODate,
  type Prediction,
} from '@selene/core';
import { Card, CardHead, T, styles } from '../ui';
import { useStore } from '../store';

function dayTone(date: ISODate, log: DayLog | undefined, prediction: Prediction) {
  const flow = log?.flow ?? 0;
  if (flow >= Flow.Spotting) {
    return { bg: rgba(FLOW_COLORS[flow], 0.28), border: rgba(FLOW_COLORS[flow], 0.75) };
  }
  if (date >= prediction.nextPeriod.date && date <= prediction.nextPeriodEnd) {
    return {
      bg: rgba(PHASE_COLORS.menstrual.bright, 0.1),
      border: rgba(PHASE_COLORS.menstrual.bright, 0.42),
    };
  }
  if (date === prediction.ovulation.date) {
    return {
      bg: rgba(PHASE_COLORS.ovulation.bright, 0.16),
      border: rgba(PHASE_COLORS.ovulation.bright, 0.6),
    };
  }
  if (date >= prediction.fertileWindow.start && date <= prediction.fertileWindow.end) {
    return { bg: rgba(PHASE_COLORS.fertile.bright, 0.1), border: 'transparent' };
  }
  return { bg: 'rgba(255,255,255,0.022)', border: 'transparent' };
}

export function CycleScreen({
  prediction,
  onPickDate,
}: {
  prediction: Prediction;
  onPickDate: (d: ISODate) => void;
}) {
  const { logFor, settings } = useStore();
  const [month, setMonth] = useState<ISODate>(() => startOfMonth(prediction.today));

  const first = startOfMonth(month);
  const total = daysInMonth(month);
  const lead = (weekday(first) - settings.weekStart + 7) % 7;
  const heads =
    settings.weekStart === 1 ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const cells: (ISODate | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => addDays(first, i)),
  ];

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <View style={[styles.row, styles.between]}>
          <Text style={styles.h2}>
            {monthName(month)} <Text style={{ color: T.ink3 }}>{month.slice(0, 4)}</Text>
          </Text>
          <View style={styles.row}>
            <Pressable accessibilityLabel="Предыдущий месяц" onPress={() => setMonth((m) => addMonths(m, -1))} style={styles.chip}>
              <Text style={{ color: T.ink }}>←</Text>
            </Pressable>
            <Pressable accessibilityLabel="Следующий месяц" onPress={() => setMonth((m) => addMonths(m, 1))} style={styles.chip}>
              <Text style={{ color: T.ink }}>→</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row' }}>
          {heads.map((h, i) => (
            <Text key={i} style={[styles.eyebrow, { flex: 1, textAlign: 'center', fontSize: 9 }]}>
              {h}
            </Text>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((date, i) => {
            if (!date) return <View key={`pad-${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
            const log = logFor(date);
            const has = !!log.flow || !!Object.keys(log.symptoms ?? {}).length;
            const tone = dayTone(date, has ? log : undefined, prediction);
            const isToday = date === prediction.today;
            return (
              <View key={date} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}>
                <Pressable
                  onPress={() => onPickDate(date)}
                  accessibilityLabel={date}
                  style={{
                    flex: 1,
                    borderRadius: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: tone.bg,
                    borderWidth: 1,
                    borderColor: isToday ? T.ink : tone.border,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: T.mono,
                      fontSize: 11.5,
                      color: date > prediction.today ? T.ink4 : T.ink2,
                      fontWeight: isToday ? '700' : '400',
                    }}
                  >
                    {Number(date.slice(8, 10))}
                  </Text>
                  {Object.keys(log.symptoms ?? {}).length ? (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 4,
                        width: 3,
                        height: 3,
                        borderRadius: 2,
                        backgroundColor: T.ink2,
                      }}
                    />
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </Card>

      <Card>
        <CardHead title="Обозначения" />
        <View style={{ gap: 8 }}>
          {[
            { c: FLOW_COLORS[3], label: 'Отмеченные выделения' },
            { c: PHASE_COLORS.menstrual.bright, label: 'Прогноз менструации' },
            { c: PHASE_COLORS.fertile.bright, label: 'Фертильное окно' },
            { c: PHASE_COLORS.ovulation.bright, label: 'Ожидаемая овуляция' },
          ].map((k) => (
            <View key={k.label} style={styles.row}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: k.c }} />
              <Text style={styles.small}>{k.label}</Text>
            </View>
          ))}
        </View>
      </Card>
    </View>
  );
}
