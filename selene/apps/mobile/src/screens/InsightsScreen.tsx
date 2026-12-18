import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import {
  PHASE_COLORS,
  SYMPTOM_BY_ID,
  buildCycles,
  formatShort,
  rgba,
  type Prediction,
} from '@selene/core';
import { Card, CardHead, Stat, T, styles } from '../ui';
import { useStore } from '../store';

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
        <CardHead title="Your numbers" aside={`${stats.n} cycles`} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Stat label="Cycle length" value={stats.meanLength.toFixed(1)} unit="d" />
          <Stat label="Variation" value={`±${stats.sdLength.toFixed(1)}`} unit="d" />
          <Stat label="Period" value={stats.meanBleedDays.toFixed(1)} unit="d" />
          <Stat label="Luteal phase" value={stats.lutealLength.toFixed(1)} unit="d" />
          <Stat
            label="Regularity"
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
            label="Range"
            value={stats.shortest && stats.longest ? `${stats.shortest}–${stats.longest}` : '—'}
            unit={stats.shortest ? 'd' : undefined}
          />
        </View>
      </Card>

      {cycles.length >= 2 ? (
        <Card>
          <CardHead title="Cycle history" aside={`last ${cycles.length}`} />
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
          <CardHead title="Lead times" aside="premenstrual" />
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
                  {m.typicalDay}d before · {m.cyclesSeen} cycles
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.footnote}>
            These track the end of your cycle rather than a fixed calendar day — they are what move the
            prediction when you log them.
          </Text>
        </Card>
      ) : null}

      <Card>
        <CardHead title="What the model noticed" />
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
        Everything is stored on this device. Selene is not a medical device, not a diagnosis, and not a
        contraceptive method. Last recalculated {formatShort(prediction.today)}.
      </Text>
    </View>
  );
}
