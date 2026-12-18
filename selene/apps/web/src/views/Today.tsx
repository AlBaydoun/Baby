import { motion } from 'motion/react';
import {
  PHASE_BLURBS,
  PHASE_LABELS,
  SYMPTOM_BY_ID,
  daysWord,
  diffDays,
  formatLong,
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
  { key: 'estrogen', label: 'Эстроген', color: PHASE_COLORS.follicular.bright },
  { key: 'progesterone', label: 'Прогестерон', color: PHASE_COLORS.luteal.bright },
  { key: 'lh', label: 'ЛГ', color: PHASE_COLORS.ovulation.bright },
] as const;

export function Hero({ prediction, compact = false }: { prediction: Prediction; compact?: boolean }) {
  const color = PHASE_COLORS[prediction.phase];
  const days = diffDays(prediction.today, prediction.nextPeriod.date);

  return (
    <div className="hero" style={compact ? { paddingTop: 24 } : undefined}>
      <CycleRing prediction={prediction} size={compact ? 260 : 300}>
        <span className="eyebrow">День цикла</span>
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
          ? `Задержка ${daysWord(prediction.daysLate)}`
          : days === 0
            ? 'Менструация ожидается сегодня'
            : `Менструация ${relativeDays(prediction.today, prediction.nextPeriod.date)}`}
      </motion.p>
      <motion.p
        className="small"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.68, duration: 0.6 }}
      >
        {formatShort(prediction.nextPeriod.earliest)} – {formatShort(prediction.nextPeriod.latest)} ·{' '}
        {Math.round(prediction.nextPeriod.confidence * 100)}% уверенности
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
          aside={`пройдено ${Math.round(prediction.phaseProgress * 100)}%`}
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
          Уровни гормонов смоделированы по форме вашего прогнозируемого цикла, а не измерены.
        </p>
      </Card>

      <Card delay={0.62}>
        <CardHead
          title="Сегодня"
          aside={loggedCount ? `отмечено: ${loggedCount}` : 'пока ничего не отмечено'}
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
            Модель точнее с каждым отмеченным днём. Даже одно касание — как вы спали, есть ли
            вздутие — помогает ей узнать ваш ритм.
          </p>
        )}
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button type="button" className="btn primary" onClick={onLog}>
            Отметить сегодня
          </button>
          {settings.demo ? <span className="small" style={{ alignSelf: 'center' }}>Загружены демо-данные</span> : null}
        </div>
      </Card>

      {upcoming.length ? (
        <Card delay={0.69}>
          <CardHead title="Что вероятно дальше" aside="ближайшие 5 дней" />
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
            Выучено по тому, когда эти симптомы появлялись в ваших прошлых циклах, с учётом того,
            насколько стабильно они повторяются.
          </p>
        </Card>
      ) : null}

      <Card delay={0.76}>
        <CardHead
          title="Фертильное окно"
          aside={settings.goal === 'avoid' ? 'для осведомлённости' : undefined}
        />
        {prediction.ovulationPassed && prediction.nextCycleFertileWindow ? (
          <p className="body">
            Окно этого цикла уже прошло — овуляция, по оценке, была{' '}
            {formatLong(prediction.ovulation.date)}. Следующее ожидается примерно с{' '}
            {formatShort(prediction.nextCycleFertileWindow.start)} по{' '}
            {formatShort(prediction.nextCycleFertileWindow.end)}, хотя в эту оценку добавляется ещё и
            неопределённость даты следующей менструации.
          </p>
        ) : (
          <p className="body">
            Вероятнее всего с {formatShort(prediction.fertileWindow.start)} по{' '}
            {formatShort(prediction.fertileWindow.end)}, пик около{' '}
            {formatLong(prediction.fertileWindow.peak)}. Овуляция ожидается{' '}
            {formatLong(prediction.ovulation.date)}
            {prediction.ovulation.earliest !== prediction.ovulation.latest
              ? ` (${formatShort(prediction.ovulation.earliest)}\u2013${formatShort(prediction.ovulation.latest)})`
              : ''}
            .
          </p>
        )}
        <p className="footnote" style={{ marginTop: 12 }}>
          Прогнозируемые окна — это оценка по вашей истории. Это не метод контрацепции, и такой
          прогноз не исключает беременность.
        </p>
      </Card>

      <p className="footnote" style={{ padding: '4px 4px 0' }}>
        Всё, что вы отмечаете, остаётся на этом устройстве — без аккаунта и без сервера.{' '}
        {prediction.stats.n > 0
          ? `Полных циклов в расчёте: ${prediction.stats.n}.`
          : 'Отметьте начало менструации, чтобы начать.'}{' '}
        Пересчитано {formatLong(prediction.today)}.
      </p>
    </>
  );
}
