import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  FLOW_COLORS,
  FLOW_LABELS,
  Flow,
  INTENSITY_LABELS,
  MUCUS_LABELS,
  SYMPTOMS,
  addDays,
  formatShort,
  relativeDays,
  type ISODate,
  type Intensity,
  type Mucus,
} from '@selene/core';
import { Card, CardHead, Chip, T, styles } from '../ui';
import { useStore } from '../store';

const MUCUS_ORDER: Mucus[] = ['dry', 'sticky', 'creamy', 'watery', 'eggwhite'];

/**
 * Logging on the phone.
 *
 * Same one-control-four-states interaction as the web app — tap to add at
 * moderate, tap again for strong, then mild, then off — with a haptic tick so
 * it can be done without looking.
 */
export function LogScreen({ date, onDateChange }: { date: ISODate; onDateChange: (d: ISODate) => void }) {
  const { logFor, patchLog, today } = useStore();
  const log = logFor(date);
  const [open, setOpen] = useState<string | null>('pain');

  const tick = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const cycleSymptom = (id: string) => {
    const current = log.symptoms?.[id];
    const next: Record<string, Intensity> = { ...(log.symptoms ?? {}) };
    if (!current) next[id] = 2;
    else if (current === 2) next[id] = 3;
    else if (current === 3) next[id] = 1;
    else delete next[id];
    patchLog(date, { symptoms: next });
    tick();
  };

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <View style={[styles.row, styles.between]}>
          <View>
            <Text style={styles.eyebrow}>{relativeDays(today, date)}</Text>
            <Text style={[styles.h2, { marginTop: 4 }]}>{formatShort(date)}</Text>
          </View>
          <View style={styles.row}>
            <Pressable
              accessibilityLabel="Предыдущий день"
              onPress={() => onDateChange(addDays(date, -1))}
              style={styles.chip}
            >
              <Text style={{ color: T.ink }}>←</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Следующий день"
              disabled={date >= today}
              onPress={() => onDateChange(addDays(date, 1))}
              style={[styles.chip, date >= today && { opacity: 0.35 }]}
            >
              <Text style={{ color: T.ink }}>→</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.eyebrow}>Выделения</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {FLOW_LABELS.map((label, i) => (
            <Chip
              key={label}
              label={label}
              color={FLOW_COLORS[i]}
              active={log.flow === i}
              onPress={() => {
                patchLog(date, { flow: log.flow === i ? undefined : (i as Flow) });
                tick();
              }}
            />
          ))}
        </View>
      </Card>

      {CATEGORY_ORDER.map((cat) => {
        const items = SYMPTOMS.filter((s) => s.category === cat);
        const active = items.filter((s) => log.symptoms?.[s.id]).length;
        const isOpen = open === cat;
        return (
          <Card key={cat}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? null : cat)}
              style={[styles.row, styles.between]}
            >
              <Text style={styles.h2}>{CATEGORY_LABELS[cat]}</Text>
              <View style={styles.row}>
                {active ? (
                  <Text
                    style={{
                      fontFamily: T.mono,
                      fontSize: 11,
                      color: CATEGORY_COLORS[cat],
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: CATEGORY_COLORS[cat] + '24',
                      overflow: 'hidden',
                    }}
                  >
                    {active}
                  </Text>
                ) : null}
                <Text style={styles.small}>{isOpen ? '⌃' : '⌄'}</Text>
              </View>
            </Pressable>

            {isOpen ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {items.map((s) => {
                  const level = log.symptoms?.[s.id];
                  return (
                    <Chip
                      key={s.id}
                      label={s.label}
                      icon={s.icon}
                      color={CATEGORY_COLORS[cat]}
                      active={!!level}
                      badge={level ? INTENSITY_LABELS[level] : undefined}
                      onPress={() => cycleSymptom(s.id)}
                    />
                  );
                })}
              </View>
            ) : null}
          </Card>
        );
      })}

      <Card>
        <CardHead title="Признаки фертильности" />
        <Text style={styles.small}>
          Необязательно — но именно они позволяют модели точно определить овуляцию, а не вычислять её.
        </Text>

        <Text style={styles.eyebrow}>Цервикальная слизь</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MUCUS_ORDER.map((m) => (
            <Chip
              key={m}
              label={MUCUS_LABELS[m]}
              color="#B07BFF"
              active={log.mucus === m}
              onPress={() => {
                patchLog(date, { mucus: log.mucus === m ? undefined : m });
                tick();
              }}
            />
          ))}
        </View>

        <Text style={styles.eyebrow}>Тест на овуляцию</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['negative', 'positive'] as const).map((r) => (
            <Chip
              key={r}
              label={r === 'positive' ? 'ЛГ положительный' : 'ЛГ отрицательный'}
              color={r === 'positive' ? '#FFC94D' : T.ink3}
              active={log.lh === r}
              onPress={() => {
                patchLog(date, { lh: log.lh === r ? undefined : r });
                tick();
              }}
            />
          ))}
        </View>
      </Card>
    </View>
  );
}
