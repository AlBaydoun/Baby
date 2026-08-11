import { motion } from 'motion/react';
import {
  PHASE_BLURBS,
  PHASE_LABELS,
  SYMPTOM_BY_ID,
  diffDays,
  formatShort,
  relativeDays,
  type Prediction,
} from '@selene/core';
import { PHASE_COLORS, rgba } from '../theme';
import { Card, CardHead, Meter, NumberRoll } from '../ui';
import { CycleRing } from '../CycleRing';
import { useStore } from '../store';

/** Hormones worth showing on the home screen, in the order they peak. */
const HORMONE_ROWS = [
  { key: 'estrogen', label: 'Estrogen', color: PHASE_COLORS.follicular.bright },
  { key: 'progesterone', label: 'Progesterone', color: PHASE_COLORS.luteal.bright },
  { key: 'lh', label: 'LH', color: PHASE_COLORS.ovulation.bright },
] as const;

export function Hero({ prediction, compact = false }: { prediction: Prediction; compact?: boolean }) {
  const color = PHASE_COLORS[prediction.phase];
  const days = diffDays(prediction.today, prediction.nextPeriod.date);

  return (
    <div className="hero" style={compact ? { paddingTop: 24 } : undefined}>
      <CycleRing prediction={prediction} size={compact ? 260 : 300}>
        <span className="eyebrow">Cycle day</span>
        <span
          className="day-number"
          style={{ ['--phase-glow' as string]: rgba(color.bright, 0.45) }}
        >
          <NumberRoll value={prediction.cycleDay ?? 1} />
        </span>
        <span
          className="phase-pill"
          style={{
            ['--phase-line' as string]: rgba(color.bright, 0.4),
            ['--phase-fill' as string]: rgba(color.bright, 0.12),
            ['--phase-ink' as string]: color.bright,
          }}
        >
          <span className="phase-dot" />
          {PHASE_LABELS[prediction.phase]}
        </span>
      </CycleRing>

      <motion.p
        className="h1"
        style={{ marginTop: 18 }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
      >
        {prediction.daysLate > 0
          ? `Period ${prediction.daysLate} day${prediction.daysLate === 1 ? '' : 's'} late`
          : days === 0
            ? 'Period expected today'
            : `Period ${relativeDays(prediction.today, prediction.nextPeriod.date)}`}
      </motion.p>
      <motion.p
        className="small"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.68, duration: 0.6 }}
      >
        {formatShort(prediction.nextPeriod.earliest)} – {formatShort(prediction.nextPeriod.latest)} ·{' '}
        {Math.round(prediction.nextPeriod.confidence * 100)}% confidence
      </motion.p>
    </div>
  );
}

export function TodayView({ prediction, onLog }: { prediction: Prediction; onLog: () => void }) {
  const { logFor, settings } = useStore();
  const todayLog = logFor(prediction.today);
  const color = PHASE_COLORS[prediction.phase];

  // What the model expects to feel like over the next few days.
  const upcoming = Object.entries(prediction.symptomForecast)
    .map(([id, days]) => {
      const soon = days.slice(0, 5);
      const peak = soon.reduce((best, d) => (d.probability > best.probability ? d : best), soon[0]);
      return { id, peak };
    })
    .filter((s) => s.peak && s.peak.probability > 0.3)
    .sort((a, b) => b.peak.probability - a.peak.probability)
    .slice(0, 5);

  const loggedCount = Object.keys(todayLog.symptoms ?? {}).length;

  return (
    <>
      <Card delay={0.55}>
        <CardHead
          title={PHASE_LABELS[prediction.phase]}
          aside={`${Math.round(prediction.phaseProgress * 100)}% through`}
        />
        <p className="body">{PHASE_BLURBS[prediction.phase]}</p>
        <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          {HORMONE_ROWS.map((h, i) => (
            <Meter
              key={h.key}
              label={h.label}
              value={prediction.hormones[h.key]}
              color={h.color}
              delay={0.1 + i * 0.08}
            />
          ))}
        </div>
        <p className="footnote" style={{ marginTop: 14 }}>
          Hormone levels are modelled from the shape of your predicted cycle, not measured.
        </p>
      </Card>

      <Card delay={0.62}>
        <CardHead
          title="Today"
          aside={loggedCount ? `${loggedCount} logged` : 'nothing logged yet'}
        />
        {loggedCount ? (
          <div className="chip-grid">
            {Object.entries(todayLog.symptoms ?? {}).map(([id, level]) => (
              <span
                key={id}
                className="chip"
                aria-pressed="true"
                style={{ ['--chip-color' as string]: color.bright }}
              >
                <span className="chip-icon">{SYMPTOM_BY_ID[id]?.icon ?? '•'}</span>
                {SYMPTOM_BY_ID[id]?.label ?? id}
                <span className="chip-level">{level}</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="body">
            The model gets sharper with every day you record. Even a single tap — how you slept, whether
            you're bloated — feeds the timing it learns.
          </p>
        )}
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button type="button" className="btn primary" onClick={onLog}>
            Log today
          </button>
          {settings.demo ? <span className="small" style={{ alignSelf: 'center' }}>Sample data loaded</span> : null}
        </div>
      </Card>

      {upcoming.length ? (
        <Card delay={0.69}>
          <CardHead title="What's likely next" aside="next 5 days" />
          <div style={{ display: 'grid', gap: 12 }}>
            {upcoming.map((s, i) => {
              const def = SYMPTOM_BY_ID[s.id];
              return (
                <div key={s.id} className="row between">
                  <span className="row" style={{ gap: 9 }}>
                    <span className="chip-icon" style={{ color: color.bright }}>
                      {def?.icon ?? '•'}
                    </span>
                    <span style={{ fontSize: 14 }}>{def?.label ?? s.id}</span>
                  </span>
                  <span className="row" style={{ gap: 10 }}>
                    <span className="small">{formatShort(s.peak.date)}</span>
                    <span
                      className="num"
                      style={{ fontSize: 13, color: 'var(--ink)', minWidth: 34, textAlign: 'right' }}
                    >
                      {Math.round(s.peak.probability * 100)}%
                    </span>
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: s.peak.probability }}
                      transition={{ delay: 0.2 + i * 0.06, type: 'spring', stiffness: 180, damping: 26 }}
                      style={{
                        display: 'block',
                        width: 52,
                        height: 4,
                        borderRadius: 3,
                        transformOrigin: 'left',
                        background: color.bright,
                      }}
                    />
                  </span>
                </div>
              );
            })}
          </div>
          <p className="footnote" style={{ marginTop: 14 }}>
            Learned from when these showed up in your own past cycles, weighted by how consistently
            they land.
          </p>
        </Card>
      ) : null}

      <Card delay={0.76}>
        <CardHead
          title={prediction.ovulationPassed ? 'Fertile window' : 'Fertile window'}
          aside={settings.goal === 'avoid' ? 'awareness' : undefined}
        />
        {prediction.ovulationPassed && prediction.nextCycleFertileWindow ? (
          <p className="body">
            This cycle's window has passed — ovulation was estimated for{' '}
            {formatShort(prediction.ovulation.date)}. The next one is expected around{' '}
            {formatShort(prediction.nextCycleFertileWindow.start)} to{' '}
            {formatShort(prediction.nextCycleFertileWindow.end)}, though that estimate carries the
            uncertainty of your next period date on top of everything else.
          </p>
        ) : (
          <p className="body">
            Most likely {formatShort(prediction.fertileWindow.start)} to{' '}
            {formatShort(prediction.fertileWindow.end)}, peaking around{' '}
            {formatShort(prediction.fertileWindow.peak)}. Ovulation is estimated for{' '}
            {formatShort(prediction.ovulation.date)}
            {prediction.ovulation.earliest !== prediction.ovulation.latest
              ? ` (${formatShort(prediction.ovulation.earliest)}\u2013${formatShort(prediction.ovulation.latest)})`
              : ''}
            .
          </p>
        )}
        <p className="footnote" style={{ marginTop: 12 }}>
          Predicted windows are estimates from your history. They are not a contraceptive method and
          cannot rule out pregnancy.
        </p>
      </Card>

      <p className="footnote" style={{ padding: '4px 4px 0' }}>
        Everything you log stays on this device — there is no account and no server.{' '}
        {prediction.stats.n > 0
          ? `Working from ${prediction.stats.n} complete cycle${prediction.stats.n === 1 ? '' : 's'}.`
          : 'Log a period start to begin.'}{' '}
        Recalculated {formatShort(prediction.today)}.
      </p>
    </>
  );
}
