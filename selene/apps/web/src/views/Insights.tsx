import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  SYMPTOM_BY_ID,
  buildCycles,
  cumulativeStartProbability,
  diffDays,
  daysWord,
  formatShort,
  plural,
  type Prediction,
} from '@selene/core';
import { CycleHistory, HormoneCurves, PredictionPmf, SymptomRing, FertilityStrip } from '../charts';
import { PHASE_COLORS, rgba } from '../theme';
import { Card, CardHead, Segmented, Stat } from '../ui';
import { useStore } from '../store';
import { phaseSegments } from '../CycleRing';

/** Russian uses a decimal comma: «30,2». */
const inCycles = (n: number) => `${n} ${plural(n, ['цикле', 'циклах', 'циклах'])}`;
const f1 = (x: number) => x.toFixed(1).replace('.', ',');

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
        <CardHead title="Ваши показатели" aside={`полных циклов: ${stats.n}`} />
        <div className="stat-grid">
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
                  ? 'var(--notice)'
                  : 'var(--attention)'
            }
          />
          <Stat
            label="Диапазон"
            value={stats.shortest && stats.longest ? `${stats.shortest}–${stats.longest}` : '—'}
            unit={stats.shortest ? 'дн' : undefined}
          />
        </div>
        {Math.abs(stats.trendPerCycle) >= 0.2 ? (
          <p className="small" style={{ marginTop: 14 }}>
            Циклы {stats.trendPerCycle > 0 ? 'удлиняются' : 'укорачиваются'} примерно на{' '}
            <span className="num">{Math.abs(stats.trendPerCycle).toFixed(2).replace('.', ',')}</span> дня за цикл.
            Прогноз следует за этим сдвигом, а не усредняет его.
          </p>
        ) : null}
      </Card>

      <Card delay={0.08}>
        <CardHead title="История циклов" aside="последние 14" />
        <CycleHistory cycles={cycles} mean={stats.meanLength} sd={stats.sdLength} />
        <p className="footnote" style={{ marginTop: 10 }}>
          Полоса — ±1 стандартное отклонение вокруг вашего среднего с упором на недавние циклы.
          Пунктиром показаны циклы, которым модель не доверяет, — обычно это пропущенная отметка, а не
          настоящий 50-дневный цикл.
        </p>
      </Card>

      <Card delay={0.14}>
        <CardHead
          title="Когда начнётся менструация"
          aside={`уверенность ${Math.round(prediction.nextPeriod.confidence * 100)}%`}
        />
        <PredictionPmf event={prediction.nextPeriod} today={prediction.today} />
        <div className="stat-grid" style={{ marginTop: 14 }}>
          <Stat label="Вероятнее всего" value={formatShort(prediction.nextPeriod.date)} />
          <Stat
            label="Окно 80%"
            value={`${diffDays(prediction.nextPeriod.earliest, prediction.nextPeriod.latest) + 1}`}
            unit="дн"
          />
          <Stat
            label="С вероятностью 80% к"
            value={daysTo80 >= 0 ? formatShort(prediction.fertility[daysTo80]?.date ?? prediction.nextPeriod.latest) : '—'}
          />
        </div>
        <p className="footnote" style={{ marginTop: 12 }}>
          Это полное апостериорное распределение модели, а не одна догадка. Его ширина — честный
          ответ на вопрос «насколько вы уверены»: узкий пик значит, что цикл хорошо предсказуем,
          широкий холм — что действительно нет.
        </p>
      </Card>

      {prediction.symptomModels.length ? (
        <Card delay={0.2}>
          <div className="card-head">
            <h2 className="h2">Карта симптомов</h2>
            <Segmented
              layoutId="ring-mode"
              value={ringMode}
              onChange={setRingMode}
              options={[
                { value: 'timing', label: 'Кольцо' },
                { value: 'lead', label: 'Заранее' },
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
                Каждое кольцо — один симптом; яркость показывает, как часто вы отмечали его в этот
                день цикла. Нарисовано по кругу, потому что цикл — это круг: предменструальные симптомы
                оказываются прямо рядом с 1-м днём, где им и место.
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
                        за {daysWord(m.typicalDay)} · {inCycles(m.cyclesSeen)}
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
                        ЗА 16 ДНЕЙ
                      </span>
                      <span className="tick" style={{ fontSize: 9, color: 'var(--ink-4)' }}>
                        МЕНСТРУАЦИЯ
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="body">
                  Пока ни один симптом не встречался в достаточном числе циклов, чтобы модель могла
                  доверять его времени. Обычно первая закономерность видна уже после двух циклов.
                </p>
              )}
              <p className="footnote">
                Это симптомы, привязанные к <em>концу</em> цикла, а не к дате в календаре, — именно
                они сдвигают прогноз, когда вы их отмечаете.
              </p>
            </div>
          )}
        </Card>
      ) : null}

      <Card delay={0.26}>
        <CardHead title="Форма гормонального фона" aside="иллюстрация" />
        <HormoneCurves
          cycleDay={prediction.cycleDay ?? 1}
          ovulationDay={Math.round(ovDay)}
          length={Math.round(length)}
          bleedDays={stats.meanBleedDays}
        />
        <p className="footnote" style={{ marginTop: 12 }}>
          Формы кривых — это цикл из учебника, растянутый под ваш прогнозируемый день овуляции и
          длину цикла. Они объясняют фазы, но не являются вашими измерениями.
        </p>
      </Card>

      <Card delay={0.32}>
        <CardHead title="Шанс зачатия по дням" aside="ближайшие 32 дня" />
        <FertilityStrip days={prediction.fertility} today={prediction.today} />
        <p className="footnote" style={{ marginTop: 10 }}>
          Шанс, что незащищённый секс в этот день приведёт к зачатию, с учётом неопределённости дня
          овуляции. Это не метод контрацепции.
        </p>
      </Card>

      <Card delay={0.38}>
        <CardHead title="Что заметила модель" />
        <div>
          {prediction.insights.map((ins) => (
            <div className="insight" key={ins.id}>
              <span className={`insight-mark ${ins.level}`} />
              <div>
                <h3 className="insight-title">{ins.title}</h3>
                <p className="small" style={{ color: 'var(--ink-2)' }}>
                  {ins.body}
                </p>
                {ins.clinical ? <span className="clinical-tag">стоит обсудить с врачом</span> : null}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
