import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  SYMPTOM_BY_ID,
  buildCycles,
  cumulativeStartProbability,
  diffDays,
  formatShort,
  type Prediction,
} from '@selene/core';
import { CycleHistory, HormoneCurves, PredictionPmf, SymptomRing, FertilityStrip } from '../charts';
import { PHASE_COLORS, rgba } from '../theme';
import { Card, CardHead, Segmented, Stat } from '../ui';
import { useStore } from '../store';
import { phaseSegments } from '../CycleRing';

export function InsightsView({ prediction }: { prediction: Prediction }) {
  const { logs } = useStore();
  const cycles = useMemo(() => buildCycles(logs, prediction.today), [logs, prediction.today]);
  const [ringMode, setRingMode] = useState<'timing' | 'lead'>('timing');
  const stats = prediction.stats;
  const { length, ovDay } = phaseSegments(prediction);

  const cumulative = useMemo(
    () => cumulativeStartProbability(prediction.nextPeriod, 30),
    [prediction.nextPeriod],
  );
  const daysTo80 = cumulative.findIndex((p) => p >= 0.8);

  const premenstrual = prediction.symptomModels
    .filter((m) => m.anchor === 'premenstrual' && m.cyclesSeen >= 2 && m.typicalDay <= 10)
    .slice(0, 8);

  return (
    <>
      <Card delay={0.02}>
        <CardHead title="Your numbers" aside={`${stats.n} complete cycles`} />
        <div className="stat-grid">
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
                  ? 'var(--notice)'
                  : 'var(--attention)'
            }
          />
          <Stat
            label="Range"
            value={stats.shortest && stats.longest ? `${stats.shortest}–${stats.longest}` : '—'}
            unit={stats.shortest ? 'd' : undefined}
          />
        </div>
        {Math.abs(stats.trendPerCycle) >= 0.2 ? (
          <p className="small" style={{ marginTop: 14 }}>
            Trending {stats.trendPerCycle > 0 ? 'longer' : 'shorter'} by{' '}
            <span className="num">{Math.abs(stats.trendPerCycle).toFixed(2)}</span> days per cycle. The
            forecast follows this drift rather than averaging it out.
          </p>
        ) : null}
      </Card>

      <Card delay={0.08}>
        <CardHead title="Cycle history" aside="last 14" />
        <CycleHistory cycles={cycles} mean={stats.meanLength} sd={stats.sdLength} />
        <p className="footnote" style={{ marginTop: 10 }}>
          The band is ±1 standard deviation around your recency-weighted average. Dashed columns are
          cycles the model treats as suspect — usually a missed log rather than a real 50-day cycle.
        </p>
      </Card>

      <Card delay={0.14}>
        <CardHead
          title="When the next period starts"
          aside={`${Math.round(prediction.nextPeriod.confidence * 100)}% confidence`}
        />
        <PredictionPmf event={prediction.nextPeriod} today={prediction.today} />
        <div className="stat-grid" style={{ marginTop: 14 }}>
          <Stat label="Most likely" value={formatShort(prediction.nextPeriod.date)} />
          <Stat
            label="80% window"
            value={`${diffDays(prediction.nextPeriod.earliest, prediction.nextPeriod.latest) + 1}`}
            unit="d wide"
          />
          <Stat
            label="80% chance by"
            value={daysTo80 >= 0 ? formatShort(prediction.fertility[daysTo80]?.date ?? prediction.nextPeriod.latest) : '—'}
          />
        </div>
        <p className="footnote" style={{ marginTop: 12 }}>
          This is the model's full posterior, not a single guess. Its width is the honest answer to
          "how sure are you" — a narrow spike means your cycle is highly predictable, a broad hump
          means it genuinely isn't.
        </p>
      </Card>

      {prediction.symptomModels.length ? (
        <Card delay={0.2}>
          <div className="card-head">
            <h2 className="h2">Symptom signature</h2>
            <Segmented
              layoutId="ring-mode"
              value={ringMode}
              onChange={setRingMode}
              options={[
                { value: 'timing', label: 'Ring' },
                { value: 'lead', label: 'Lead time' },
              ]}
            />
          </div>

          {ringMode === 'timing' ? (
            <>
              <SymptomRing models={prediction.symptomModels} length={Math.round(length)} />
              <div className="legend" style={{ marginTop: 10, justifyContent: 'center' }}>
                {prediction.symptomModels.slice(0, 6).map((m, i) => {
                  const palette = [
                    PHASE_COLORS.menstrual.bright,
                    PHASE_COLORS.follicular.bright,
                    PHASE_COLORS.fertile.bright,
                    PHASE_COLORS.ovulation.bright,
                    PHASE_COLORS.luteal.bright,
                    '#FF8A6B',
                  ];
                  return (
                    <span className="legend-item" key={m.symptomId}>
                      <span className="swatch" style={{ background: palette[i % palette.length] }} />
                      {SYMPTOM_BY_ID[m.symptomId]?.label ?? m.symptomId}
                    </span>
                  );
                })}
              </div>
              <p className="footnote" style={{ marginTop: 12 }}>
                Each ring is one symptom; brightness is how often you logged it on that cycle day.
                Drawn as a loop because the cycle is one — premenstrual symptoms sit right next to
                day 1, which is exactly where they belong.
              </p>
            </>
          ) : (
            <div className="stack" style={{ gap: 14 }}>
              {premenstrual.length ? (
                premenstrual.map((m, i) => (
                  <div key={m.symptomId}>
                    <div className="row between" style={{ marginBottom: 5 }}>
                      <span className="row" style={{ gap: 8 }}>
                        <span className="chip-icon" style={{ color: PHASE_COLORS.luteal.bright }}>
                          {SYMPTOM_BY_ID[m.symptomId]?.icon ?? '•'}
                        </span>
                        <span style={{ fontSize: 14 }}>
                          {SYMPTOM_BY_ID[m.symptomId]?.label ?? m.symptomId}
                        </span>
                      </span>
                      <span className="small num">
                        {m.typicalDay}d before · {m.cyclesSeen} cycles
                      </span>
                    </div>
                    <div style={{ height: 24, position: 'relative' }}>
                      {m.byDaysBefore.slice(1, 17).map((p, d) => (
                        <motion.span
                          key={d}
                          initial={{ opacity: 0, scaleY: 0.3 }}
                          animate={{ opacity: 1, scaleY: 1 }}
                          transition={{ delay: 0.1 + i * 0.04 + d * 0.012, duration: 0.3 }}
                          style={{
                            position: 'absolute',
                            right: `${(d / 16) * 100}%`,
                            bottom: 0,
                            width: `${100 / 18}%`,
                            height: `${Math.max(p * 100, 4)}%`,
                            borderRadius: 2,
                            background: rgba(PHASE_COLORS.luteal.bright, 0.25 + p * 0.75),
                          }}
                        />
                      ))}
                    </div>
                    <div className="row between">
                      <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
                        16 DAYS BEFORE
                      </span>
                      <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
                        PERIOD
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="body">
                  No symptom has appeared in enough separate cycles yet for the model to trust its
                  timing. Two cycles is usually enough for the first pattern to show up.
                </p>
              )}
              <p className="footnote">
                These are the symptoms that track the <em>end</em> of your cycle rather than a fixed
                calendar day — the ones that actually move the prediction when you log them.
              </p>
            </div>
          )}
        </Card>
      ) : null}

      <Card delay={0.26}>
        <CardHead title="Hormone shape" aside="illustrative" />
        <HormoneCurves
          cycleDay={prediction.cycleDay ?? 1}
          ovulationDay={Math.round(ovDay)}
          length={Math.round(length)}
          bleedDays={stats.meanBleedDays}
        />
        <p className="footnote" style={{ marginTop: 12 }}>
          Curve shapes are the textbook cycle, stretched to your predicted ovulation day and length.
          They explain the phases; they are not measurements of you.
        </p>
      </Card>

      <Card delay={0.32}>
        <CardHead title="Conception odds by day" aside="next 32 days" />
        <FertilityStrip days={prediction.fertility} today={prediction.today} />
        <p className="footnote" style={{ marginTop: 10 }}>
          Per-day chance that unprotected sex leads to conception, spread across the uncertainty in
          when you'll ovulate. Not a contraceptive method.
        </p>
      </Card>

      <Card delay={0.38}>
        <CardHead title="What the model noticed" />
        <div>
          {prediction.insights.map((ins) => (
            <div className="insight" key={ins.id}>
              <span className={`insight-mark ${ins.level}`} />
              <div>
                <h3 className="insight-title">{ins.title}</h3>
                <p className="small" style={{ color: 'var(--ink-2)' }}>
                  {ins.body}
                </p>
                {ins.clinical ? <span className="clinical-tag">worth raising with a clinician</span> : null}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
