import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import {
  PHASE_COLORS,
  SYMPTOM_BY_ID,
  buildCycles,
  daysWord,
  formatLong,
  formatShort,
  plural,
  rgba,
  type Prediction,
} from '@selene/core';
import { Card, CardHead, Stat, T, styles } from '../ui';
import { useStore } from '../store';

/** Russian uses a decimal comma: «30,2». */
const f1 = (x: number) => x.toFixed(1).replace('.', ',');
const inCycles = (n: number) => `${n} ${plural(n, ['цикле', 'циклах', 'циклах'])}`;

export function InsightsScreen({ prediction }: { prediction: Prediction }) {
  const { logs } = useStore();
  const stats = prediction.stats;
  const cycles = buildCycles(logs, prediction.today).filter((c) => c.length !== undefined).slice(-12);

  const lengths = cycles.map((c) => c.length!);
  const lo = Math.min(...lengths, stats.meanLength - stats.sdLength * 2) - 2;
  const hi = Math.max(...lengths, stats.meanLength + stats.sdLength * 2) + 2;
  const W = 300;
  const H = 110;
  const y = (v: number) => (1 - (v - lo) / (hi - lo)) * (H - 18) + 4;

  const premenstrual = prediction.symptomModels
    .filter((m) => m.anchor === 'premenstrual' && m.cyclesSeen >= 2 && m.typicalDay <= 10)
    .slice(0, 6);

  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Card>
        <CardHead title="Ваши показатели" aside={`полных циклов: ${stats.n}`} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Stat label="Длина цикла" value={f1(stats.meanLength)} unit="дн" />
          <Stat label="Разброс" value={`±${f1(stats.sdLength)}`} unit="дн" />
          <Stat label="Менструация" value={f1(stats.meanBleedDays)} unit="дн" />
          <Stat label="Лютеиновая фаза" value={f1(stats.lutealLength)} unit="дн" />
          <Stat
            label="Регулярность"
            value={stats.regularity}
            unit="/100"
            tone={
              stats.regularity >= 70
                ? PHASE_COLORS.follicular.bright
                : stats.regularity >= 45
                  ? T.notice
                  : T.attention
            }
          />
          <Stat
            label="Диапазон"
            value={stats.shortest && stats.longest ? `${stats.shortest}–${stats.longest}` : '—'}
            unit={stats.shortest ? 'дн' : undefined}
          />
        </View>
      </Card>

      {cycles.length >= 2 ? (
        <Card>
          <CardHead title="История циклов" aside={`последние ${cycles.length}`} />
          <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
            <Rect
              x={0}
              y={y(stats.meanLength + stats.sdLength)}
              width={W}
              height={Math.max(y(stats.meanLength - stats.sdLength) - y(stats.meanLength + stats.sdLength), 1)}
              fill={rgba('#8B7BFF', 0.09)}
              rx={4}
            />
            <Line
              x1={0}
              x2={W}
              y1={y(stats.meanLength)}
              y2={y(stats.meanLength)}
              stroke="#8B7BFF"
              strokeWidth={1}
              strokeDasharray="3,4"
              opacity={0.7}
            />
            {cycles.map((c, i) => {
              const bw = W / cycles.length;
              const top = y(c.length!);
              return (
                <Rect
                  key={c.start}
                  x={i * bw + bw * 0.18}
                  y={top}
                  width={bw * 0.64}
                  height={Math.max(H - 14 - top, 2)}
                  rx={3}
                  fill={c.suspect ? 'none' : PHASE_COLORS.luteal.bright}
                  stroke={c.suspect ? PHASE_COLORS.luteal.bright : 'none'}
                  opacity={c.suspect ? 0.8 : 0.55 + (i / cycles.length) * 0.45}
                />
              );
            })}
          </Svg>
          <Text style={styles.footnote}>
            Band is ±1 SD around your recency-weighted average. Hollow columns are cycles the model treats
            as suspect — usually a missed log.
          </Text>
        </Card>
      ) : null}

      {premenstrual.length ? (
        <Card>
          <CardHead title="Заранее" aside="до менструации" />
          <View style={{ gap: 12 }}>
            {premenstrual.map((m) => (
              <View key={m.symptomId} style={[styles.row, styles.between]}>
                <View style={styles.row}>
                  <Text style={{ fontFamily: T.mono, color: PHASE_COLORS.luteal.bright }}>
                    {SYMPTOM_BY_ID[m.symptomId]?.icon ?? '•'}
                  </Text>
                  <Text style={{ fontSize: 14, color: T.ink }}>
                    {SYMPTOM_BY_ID[m.symptomId]?.label ?? m.symptomId}
                  </Text>
                </View>
                <Text style={[styles.num, { fontSize: 12, color: T.ink2 }]}>
                  за {daysWord(m.typicalDay)} · {inCycles(m.cyclesSeen)}
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.footnote}>
            Эти симптомы привязаны к концу цикла, а не к дате в календаре, — именно они сдвигают прогноз,
            когда вы их отмечаете.
          </Text>
        </Card>
      ) : null}

      <Card>
        <CardHead title="Что заметила модель" />
        <View style={{ gap: 14 }}>
          {prediction.insights.map((ins) => (
            <View key={ins.id} style={{ flexDirection: 'row', gap: 12 }}>
              <View
                style={{
                  width: 3,
                  borderRadius: 2,
                  backgroundColor:
                    ins.level === 'attention' ? T.attention : ins.level === 'notice' ? T.notice : T.ink4,
                }}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '600', color: T.ink }}>{ins.title}</Text>
                <Text style={[styles.small, { color: T.ink2 }]}>{ins.body}</Text>
                {ins.clinical ? (
                  <Text style={[styles.eyebrow, { color: T.notice, fontSize: 9.5, marginTop: 4 }]}>
                    worth raising with a clinician
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </Card>

      <Text style={[styles.footnote, { paddingHorizontal: 4 }]}>
        Всё хранится на этом устройстве. Marina — не медицинское изделие, не диагноз и не метод
        контрацепции. Пересчитано {formatLong(prediction.today)}.
      </Text>
    </View>
  );
}
