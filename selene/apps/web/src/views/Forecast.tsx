import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  SYMPTOM_BY_ID,
  addDays,
  diffDays,
  WEEKDAYS_SHORT,
  formatLong,
  formatShort,
  weekday,
  type Prediction,
} from '@selene/core';
import { CATEGORY_COLORS, PHASE_COLORS, rgba } from '../theme';
import { Card, CardHead, Empty, Segmented } from '../ui';

const HORIZONS = [
  { value: '30', label: '30 дней' },
  { value: '60', label: '60 дней' },
] as const;

/**
 * The forecast board: one row per symptom, one column per day.
 *
 * Every cell is a genuine marginal probability — the symptom model convolved
 * with the posterior over when the next period starts — so the bands blur
 * exactly as much as the underlying uncertainty demands. A tightly predictable
 * cycle produces crisp stripes; an erratic one produces smears, and that
 * smear is the honest picture.
 */
export function ForecastView({ prediction }: { prediction: Prediction }) {
  const reduced = useReducedMotion();
  const [horizon, setHorizon] = useState<'30' | '60'>('30');
  const days = Number(horizon);

  const rows = useMemo(() => {
    return Object.entries(prediction.symptomForecast)
      .map(([id, forecast]) => {
        const slice = forecast.slice(0, days);
        const peak = slice.reduce((m, d) => Math.max(m, d.probability), 0);
        return { id, slice, peak };
      })
      .filter((r) => r.peak > 0.16)
      .sort((a, b) => b.peak - a.peak)
      .slice(0, 12);
  }, [prediction.symptomForecast, days]);

  const periodStart = diffDays(prediction.today, prediction.nextPeriod.date);
  const periodEnd = diffDays(prediction.today, prediction.nextPeriodEnd);
  const fertileStart = diffDays(prediction.today, prediction.fertileWindow.start);
  const fertileEnd = diffDays(prediction.today, prediction.fertileWindow.end);

  if (!rows.length) {
    return (
      <Card delay={0.02}>
        <Empty
          title="Пока нечего прогнозировать"
          body="Когда симптом появится в паре циклов, модель узнает, в какой части цикла он живёт, и спроецирует его вперёд. Отмечайте самочувствие несколько недель — и здесь появится прогноз."
        />
      </Card>
    );
  }

  const colWidth = 100 / days;
  // Ovulation may already be behind us this cycle, in which case there is no
  // fertile window left in range and advertising one in the key is a lie.
  const showFertileBand = fertileEnd >= 0 && fertileStart < days;

  return (
    <>
      <Card delay={0.02}>
        <div className="card-head">
          <div>
            <h2 className="h2">Прогноз симптомов</h2>
            <p className="small" style={{ marginTop: 4 }}>
              С {formatLong(prediction.today)}
            </p>
          </div>
          <Segmented
            layoutId="horizon"
            value={horizon}
            onChange={setHorizon}
            options={HORIZONS as unknown as { value: '30' | '60'; label: string }[]}
          />
        </div>

        {/* Predicted windows, on the same grid as the rows below so a symptom
            band can be read straight down against the period it precedes. */}
        <div style={{ marginBottom: 10 }}>
          <div className="row between" style={{ marginBottom: 4 }}>
            <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
              ПРОГНОЗ ОКОН
            </span>
            <span className="legend" style={{ gap: 10 }}>
              {showFertileBand ? (
                <span className="legend-item">
                  <span className="swatch" style={{ background: PHASE_COLORS.fertile.bright }} />
                  Фертильность
                </span>
              ) : null}
              {periodStart < days ? (
                <span className="legend-item">
                  <span className="swatch" style={{ background: PHASE_COLORS.menstrual.bright }} />
                  Менструация
                </span>
              ) : null}
            </span>
          </div>
          <div
            style={{
              position: 'relative',
              height: 10,
              borderRadius: 4,
              background: 'rgba(255,255,255,0.03)',
              overflow: 'hidden',
            }}
          >
            {showFertileBand ? (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
                style={{
                  position: 'absolute',
                  left: `${Math.max(fertileStart, 0) * colWidth}%`,
                  width: `${(Math.min(fertileEnd, days - 1) - Math.max(fertileStart, 0) + 1) * colWidth}%`,
                  top: 0,
                  bottom: 0,
                  background: rgba(PHASE_COLORS.fertile.bright, 0.55),
                }}
              />
            ) : null}
            {periodStart < days ? (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                style={{
                  position: 'absolute',
                  left: `${Math.max(periodStart, 0) * colWidth}%`,
                  width: `${(Math.min(periodEnd, days - 1) - Math.max(periodStart, 0) + 1) * colWidth}%`,
                  top: 0,
                  bottom: 0,
                  background: PHASE_COLORS.menstrual.bright,
                }}
              />
            ) : null}
          </div>
        </div>

        <div className="stack" style={{ gap: 10 }}>
          {rows.map((row, ri) => {
            const def = SYMPTOM_BY_ID[row.id];
            const tone = CATEGORY_COLORS[def?.category ?? 'other'] ?? PHASE_COLORS.luteal.bright;
            return (
              <div key={row.id}>
                <div className="row between" style={{ marginBottom: 4 }}>
                  <span className="row" style={{ gap: 7 }}>
                    <span className="chip-icon" style={{ color: tone, fontSize: 11 }}>
                      {def?.icon ?? '•'}
                    </span>
                    <span style={{ fontSize: 12.5, color: 'var(--ink-2)' }}>{def?.label ?? row.id}</span>
                  </span>
                  <span className="num" style={{ fontSize: 10.5, color: 'var(--ink-4)' }}>
                    пик {Math.round(row.peak * 100)}%
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    gap: 1,
                    height: 16,
                    borderRadius: 4,
                    overflow: 'hidden',
                    background: 'rgba(255,255,255,0.02)',
                  }}
                >
                  {row.slice.map((d, i) => (
                    <motion.span
                      key={d.date}
                      title={`${formatShort(d.date)} — ${Math.round(d.probability * 100)}%`}
                      initial={reduced ? { opacity: 1 } : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.05 + ri * 0.03 + i * 0.004, duration: 0.3 }}
                      style={{
                        flex: 1,
                        // Steep ramp: a 10% day should almost vanish and a 60%
                        // day should shout. A linear alpha makes every row look
                        // like the same lukewarm smear.
                        background:
                          d.probability > 0.05
                            ? rgba(tone, 0.04 + Math.pow(d.probability, 1.7) * 1.5)
                            : 'transparent',
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="row between" style={{ marginTop: 10 }}>
          <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
            {formatShort(prediction.today)}
          </span>
          <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
            {formatShort(addDays(prediction.today, days - 1))}
          </span>
        </div>

        <p className="footnote" style={{ marginTop: 14 }}>
          Каждая клетка — вероятность, что симптом появится в этот день, усреднённая по всем
          возможным датам начала следующей менструации. Где модель не уверена, полосы размываются —
          эта мягкость и есть неопределённость, а не эффект отрисовки.
        </p>
      </Card>

      <Card delay={0.1}>
        <CardHead title="Ближайшие 14 дней" />
        <div className="stack" style={{ gap: 2 }}>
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
              <motion.div
                key={date}
                className="row"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 + i * 0.025, duration: 0.3 }}
                style={{
                  gap: 12,
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: isPeriod
                    ? rgba(PHASE_COLORS.menstrual.bright, 0.12)
                    : isFertile
                      ? rgba(PHASE_COLORS.fertile.bright, 0.09)
                      : 'transparent',
                }}
              >
                <span className="num" style={{ fontSize: 11, color: 'var(--ink-3)', width: 62, flex: 'none' }}>
                  {dayName} {formatShort(date).split(' ')[1]}
                </span>
                <span style={{ fontSize: 12.5, color: 'var(--ink-2)', flex: 1 }}>
                  {isPeriod ? (
                    <span style={{ color: PHASE_COLORS.menstrual.bright }}>Ожидается менструация</span>
                  ) : top.length ? (
                    top.map((t) => SYMPTOM_BY_ID[t.id]?.label ?? t.id).join(' · ')
                  ) : (
                    <span style={{ color: 'var(--ink-4)' }}>спокойно</span>
                  )}
                </span>
                {isFertile && !isPeriod ? (
                  <span className="tick" style={{ fontSize: 9, color: PHASE_COLORS.fertile.bright }}>
                    ФЕРТИЛЬНО
                  </span>
                ) : null}
              </motion.div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
