import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  Flow,
  SYMPTOMS,
  addDays,
  formatShort,
  relativeDays,
  type DayLog,
  type ISODate,
  type Intensity,
  type Mucus,
} from '@selene/core';
import {
  CATEGORY_COLORS,
  FLOW_COLORS,
  FLOW_LABELS,
  INTENSITY_LABELS,
  MUCUS_LABELS,
  PHASE_COLORS,
  rgba,
} from '../theme';
import { SPRING } from '../ui';
import { useStore } from '../store';

const MUCUS_ORDER: Mucus[] = ['dry', 'sticky', 'creamy', 'watery', 'eggwhite'];


/**
 * The logging surface.
 *
 * Tapping a symptom records it at moderate intensity; tapping again cycles
 * mild → moderate → strong → off. One control, four states, no nested menus —
 * this is the screen people use every day, half-awake, one-handed.
 */
export function LogView({ date, onDateChange }: { date: ISODate; onDateChange: (d: ISODate) => void }) {
  const { logFor, patchLog, today } = useStore();
  const log = logFor(date);
  const [openCategory, setOpenCategory] = useState<string | null>('pain');

  const setFlow = (flow: Flow) => patchLog(date, { flow: log.flow === flow ? undefined : flow });

  const cycleSymptom = (id: string) => {
    const current = log.symptoms?.[id];
    const next: Record<string, Intensity> = { ...(log.symptoms ?? {}) };
    if (!current) next[id] = 2;
    else if (current === 2) next[id] = 3;
    else if (current === 3) next[id] = 1;
    else delete next[id];
    patchLog(date, { symptoms: next });
  };

  const patchNumber = (key: keyof DayLog, value: number | undefined) =>
    patchLog(date, { [key]: value } as Partial<DayLog>);

  const isFuture = date > today;

  return (
    <>
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div>
            <p className="eyebrow">{relativeDays(today, date)}</p>
            <h2 className="h2" style={{ marginTop: 4 }}>
              {formatShort(date)}
            </h2>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className="btn ghost"
              style={{ padding: '6px 11px' }}
              onClick={() => onDateChange(addDays(date, -1))}
              aria-label="Предыдущий день"
            >
              ←
            </button>
            <button
              type="button"
              className="btn ghost"
              style={{ padding: '6px 11px' }}
              onClick={() => onDateChange(addDays(date, 1))}
              disabled={isFuture}
              aria-label="Следующий день"
              aria-disabled={isFuture}
            >
              →
            </button>
          </div>
        </div>

        <p className="eyebrow" style={{ marginBottom: 9 }}>
          Выделения
        </p>
        <div className="chip-grid">
          {FLOW_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              className="chip"
              aria-pressed={log.flow === i}
              onClick={() => setFlow(i as Flow)}
              style={{ ['--chip-color' as string]: FLOW_COLORS[i] }}
            >
              <span
                className="chip-icon"
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 3,
                  background: i === 0 ? 'transparent' : FLOW_COLORS[i],
                  border: i === 0 ? '1px solid var(--ink-4)' : 'none',
                }}
              />
              {label}
            </button>
          ))}
        </div>
      </motion.div>

      {CATEGORY_ORDER.map((cat, ci) => {
        const items = SYMPTOMS.filter((s) => s.category === cat);
        const activeCount = items.filter((s) => log.symptoms?.[s.id]).length;
        const open = openCategory === cat;
        return (
          <motion.div
            key={cat}
            className="card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.04 + ci * 0.035 }}
          >
            <button
              type="button"
              className="card-head"
              style={{ width: '100%', marginBottom: open ? 14 : 0, textAlign: 'left' }}
              onClick={() => setOpenCategory(open ? null : cat)}
              aria-expanded={open}
            >
              <h2 className="h2">{CATEGORY_LABELS[cat]}</h2>
              <div className="row" style={{ gap: 8 }}>
                {activeCount ? (
                  <span
                    className="num"
                    style={{
                      fontSize: 11,
                      color: CATEGORY_COLORS[cat],
                      background: rgba(CATEGORY_COLORS[cat], 0.14),
                      padding: '2px 7px',
                      borderRadius: 6,
                    }}
                  >
                    {activeCount}
                  </span>
                ) : null}
                <motion.span
                  className="small"
                  animate={{ rotate: open ? 180 : 0 }}
                  transition={SPRING}
                  style={{ display: 'block' }}
                >
                  ⌄
                </motion.span>
              </div>
            </button>

            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="chip-grid">
                    {items.map((s) => {
                      const level = log.symptoms?.[s.id];
                      return (
                        <motion.button
                          key={s.id}
                          type="button"
                          className="chip"
                          aria-pressed={!!level}
                          onClick={() => cycleSymptom(s.id)}
                          whileTap={{ scale: 0.94 }}
                          transition={SPRING}
                          style={{ ['--chip-color' as string]: CATEGORY_COLORS[cat] }}
                          title={level ? INTENSITY_LABELS[level] : 'Нажмите, чтобы отметить'}
                        >
                          <span className="chip-icon">{s.icon}</span>
                          {s.label}
                          {level ? <span className="chip-level">{INTENSITY_LABELS[level]}</span> : null}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        );
      })}

      <motion.div
        className="card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <h2 className="h2" style={{ marginBottom: 16 }}>
          Как прошёл день
        </h2>

        <div className="stack" style={{ gap: 18 }}>
          <RangeRow
            label="Настроение"
            min={-2}
            max={2}
            value={log.mood ?? 0}
            display={['Ужасно', 'Плохо', 'Ровно', 'Хорошо', 'Отлично'][(log.mood ?? 0) + 2]}
            onChange={(v) => patchNumber('mood', v)}
            onClear={() => patchLog(date, { mood: undefined })}
            active={log.mood !== undefined}
          />
          <RangeRow
            label="Энергия"
            min={1}
            max={5}
            value={log.energy ?? 3}
            display={['Без сил', 'Мало', 'Ровно', 'Хорошо', 'Бодрость'][(log.energy ?? 3) - 1]}
            onChange={(v) => patchNumber('energy', v)}
            onClear={() => patchLog(date, { energy: undefined })}
            active={log.energy !== undefined}
          />
          <RangeRow
            label="Сон"
            min={0}
            max={12}
            step={0.5}
            value={log.sleepHours ?? 7.5}
            display={`${(log.sleepHours ?? 7.5).toFixed(1).replace('.', ',')} ч`}
            onChange={(v) => patchNumber('sleepHours', v)}
            onClear={() => patchLog(date, { sleepHours: undefined })}
            active={log.sleepHours !== undefined}
          />
        </div>
      </motion.div>

      <motion.div
        className="card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.34 }}
      >
        <h2 className="h2" style={{ marginBottom: 6 }}>
          Признаки фертильности
        </h2>
        <p className="small" style={{ marginBottom: 16 }}>
          Необязательно — но именно они позволяют модели точно определить овуляцию, а не вычислять её.
        </p>

        <p className="eyebrow" style={{ marginBottom: 9 }}>
          Цервикальная слизь
        </p>
        <div className="chip-grid" style={{ marginBottom: 18 }}>
          {MUCUS_ORDER.map((m, i) => (
            <button
              key={m}
              type="button"
              className="chip"
              aria-pressed={log.mucus === m}
              onClick={() => patchLog(date, { mucus: log.mucus === m ? undefined : m })}
              style={{
                ['--chip-color' as string]: `color-mix(in srgb, ${PHASE_COLORS.fertile.bright} ${(i + 1) * 20}%, ${PHASE_COLORS.follicular.bright})`,
              }}
            >
              {MUCUS_LABELS[m]}
            </button>
          ))}
        </div>

        <p className="eyebrow" style={{ marginBottom: 9 }}>
          Тест на овуляцию
        </p>
        <div className="chip-grid" style={{ marginBottom: 18 }}>
          {(['negative', 'positive'] as const).map((r) => (
            <button
              key={r}
              type="button"
              className="chip"
              aria-pressed={log.lh === r}
              onClick={() => patchLog(date, { lh: log.lh === r ? undefined : r })}
              style={{
                ['--chip-color' as string]:
                  r === 'positive' ? PHASE_COLORS.ovulation.bright : 'var(--ink-3)',
              }}
            >
              {r === 'positive' ? 'ЛГ положительный' : 'ЛГ отрицательный'}
            </button>
          ))}
        </div>

        <div className="row between" style={{ gap: 14 }}>
          <label className="eyebrow" htmlFor="bbt-input">
            Базальная температура
          </label>
          <div className="row" style={{ gap: 8 }}>
            <input
              id="bbt-input"
              className="num"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="34"
              max="40"
              placeholder="36.50"
              value={log.bbt ?? ''}
              onChange={(e) =>
                patchLog(date, { bbt: e.target.value === '' ? undefined : Number(e.target.value) })
              }
              style={{
                width: 96,
                padding: '9px 11px',
                borderRadius: 10,
                border: '1px solid var(--hairline)',
                background: 'rgba(255,255,255,0.03)',
                textAlign: 'right',
              }}
            />
            <span className="small">°C</span>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.38 }}
      >
        <label className="eyebrow" htmlFor="notes" style={{ display: 'block', marginBottom: 9 }}>
          Заметки
        </label>
        <textarea
          id="notes"
          rows={3}
          placeholder="Всё, что хочется запомнить об этом дне."
          value={log.notes ?? ''}
          onChange={(e) => patchLog(date, { notes: e.target.value || undefined })}
          style={{
            width: '100%',
            resize: 'vertical',
            padding: '11px 12px',
            borderRadius: 12,
            border: '1px solid var(--hairline)',
            background: 'rgba(255,255,255,0.03)',
            fontSize: 14,
            lineHeight: 1.5,
          }}
        />
      </motion.div>
    </>
  );
}

function RangeRow({
  label,
  min,
  max,
  step = 1,
  value,
  display,
  onChange,
  onClear,
  active,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  display: string;
  onChange: (v: number) => void;
  onClear: () => void;
  active: boolean;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="row between" style={{ marginBottom: 2 }}>
        <span className="eyebrow">{label}</span>
        <button
          type="button"
          className="small"
          onClick={onClear}
          style={{ color: active ? 'var(--ink)' : 'var(--ink-4)' }}
        >
          {active ? display : 'не указано'}
        </button>
      </div>
      <input
        className="slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--pct' as string]: `${pct}%` }}
      />
    </div>
  );
}
