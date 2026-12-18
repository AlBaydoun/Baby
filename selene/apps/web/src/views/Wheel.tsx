import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flow,
  addDays,
  addMonths,
  daysInMonth,
  diffDays,
  formatShort,
  monthName,
  plural,
  startOfMonth,
  weekday,
  type DayLog,
  type ISODate,
  type Prediction,
} from '@selene/core';
import { FLOW_COLORS, PHASE_COLORS, rgba } from '../theme';
import { Card, CardHead } from '../ui';
import { phaseSegments } from '../CycleRing';
import { useStore } from '../store';

// ---------------------------------------------------------------------------
// The orbital wheel
// ---------------------------------------------------------------------------

/**
 * The cycle as a tilted orbit.
 *
 * Projected by hand rather than with CSS 3D transforms: sampling the ellipse
 * lets each segment be drawn back-to-front with its own width and opacity, so
 * the far side genuinely recedes and today's marker can sit *in front of* the
 * ring rather than on a flat overlay. Drag to spin it.
 */
function OrbitalWheel({
  prediction,
  onPick,
}: {
  prediction: Prediction;
  onPick: (cycleDay: number) => void;
}) {
  const reduced = useReducedMotion();
  const { segments, length } = useMemo(() => phaseSegments(prediction), [prediction]);
  const [spin, setSpin] = useState(0);
  const drag = useRef<{ x: number; base: number } | null>(null);
  const velocity = useRef(0);
  const raf = useRef(0);

  const W = 340;
  const H = 230;
  const cx = W / 2;
  const cy = H * 0.52;
  const rx = W * 0.42;
  const ry = H * 0.23;

  const cycleDay = prediction.cycleDay ?? 1;

  // Put today at the front of the orbit by default.
  const baseRotation = -((cycleDay - 1) / length) * Math.PI * 2 + Math.PI / 2;

  const phaseOf = (day: number) => {
    const d = ((day - 1) % length) + 1;
    for (const s of segments) if (d >= s.from && d < s.to) return s.key;
    return 'luteal' as const;
  };

  const project = (day: number) => {
    const theta = ((day - 1) / length) * Math.PI * 2 + baseRotation + spin;
    const depth = Math.sin(theta); // +1 = nearest the viewer
    return {
      x: cx + Math.cos(theta) * rx,
      y: cy + depth * ry,
      depth,
    };
  };

  // Inertial spin after a flick.
  useEffect(() => {
    if (reduced) return;
    const tick = () => {
      if (!drag.current && Math.abs(velocity.current) > 0.0002) {
        setSpin((s) => s + velocity.current);
        velocity.current *= 0.94;
        raf.current = requestAnimationFrame(tick);
      }
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [spin, reduced]);

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, base: spin };
    velocity.current = 0;
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const delta = ((e.clientX - drag.current.x) / W) * Math.PI * 2;
    velocity.current = delta * 0.06;
    setSpin(drag.current.base + delta);
  };
  const onUp = () => {
    drag.current = null;
  };

  // Sample the ring finely, then paint back-to-front.
  const samples = useMemo(() => {
    const out: { x: number; y: number; depth: number; day: number }[] = [];
    const n = length * 6;
    for (let i = 0; i <= n; i++) {
      const day = 1 + (i / n) * length;
      out.push({ ...project(day), day });
    }
    return out;
  }, [length, spin, baseRotation, prediction]);

  const strokes = useMemo(() => {
    const segs: { d: string; depth: number; color: string; day: number }[] = [];
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      segs.push({
        d: `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
        depth: (a.depth + b.depth) / 2,
        color: PHASE_COLORS[phaseOf(Math.round(a.day))].bright,
        day: a.day,
      });
    }
    return segs.sort((p, q) => p.depth - q.depth);
  }, [samples]);

  const today = project(cycleDay);
  const periodDay = cycleDay + diffDays(prediction.today, prediction.nextPeriod.date);
  const ovuDay = cycleDay + diffDays(prediction.today, prediction.ovulation.date);
  const marks = [
    { day: periodDay, color: PHASE_COLORS.menstrual.bright, label: 'Менструация' },
    { day: ovuDay, color: PHASE_COLORS.ovulation.bright, label: 'Овуляция' },
  ].filter((m) => m.day >= 1 && m.day <= length + 1);

  return (
    <div
      style={{ touchAction: 'pan-y', cursor: 'grab' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Цикл в виде наклонной орбиты">
        <ellipse cx={cx} cy={cy + ry * 0.9} rx={rx * 0.86} ry={ry * 0.34} fill="rgba(0,0,0,0.34)" filter="blur(6px)" />

        {strokes.map((s, i) => (
          <path
            key={i}
            d={s.d}
            stroke={s.color}
            strokeWidth={1.4 + (s.depth + 1) * 2.1}
            strokeLinecap="round"
            opacity={0.2 + ((s.depth + 1) / 2) * 0.72}
            fill="none"
          />
        ))}

        {/* day ticks, painted with the same depth ordering */}
        {[...Array(length)].map((_, i) => {
          const day = i + 1;
          const p = project(day);
          const front = (p.depth + 1) / 2;
          const isToday = day === cycleDay;
          if (isToday) return null;
          return (
            <circle
              key={day}
              cx={p.x}
              cy={p.y}
              r={0.9 + front * 1.5}
              fill="var(--ink)"
              opacity={0.12 + front * 0.4}
            />
          );
        })}

        {marks.map((m) => {
          const p = project(m.day);
          const front = (p.depth + 1) / 2;
          return (
            <g key={m.label} opacity={0.35 + front * 0.65}>
              <circle cx={p.x} cy={p.y} r={2.6 + front * 2.4} fill={m.color} />
              <circle cx={p.x} cy={p.y} r={5 + front * 5} fill="none" stroke={m.color} strokeWidth={0.8} opacity={0.5} />
              <text
                className="tick"
                x={p.x}
                y={p.y - 10 - front * 5}
                textAnchor="middle"
                fill={m.color}
                opacity={front > 0.35 ? 1 : 0}
              >
                {m.label.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* today, always drawn last so it reads as nearest */}
        <g>
          {!reduced ? (
            <motion.circle
              cx={today.x}
              cy={today.y}
              r={6}
              fill="none"
              stroke={PHASE_COLORS[prediction.phase].bright}
              strokeWidth={1.2}
              animate={{ r: [6, 16], opacity: [0.65, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
            />
          ) : null}
          <circle cx={today.x} cy={today.y} r={7} fill="var(--ground)" />
          <circle cx={today.x} cy={today.y} r={4.6} fill={PHASE_COLORS[prediction.phase].bright} />
        </g>

        <text className="tick" x={cx} y={cy - 4} textAnchor="middle" fill="var(--ink-3)">
          {length} {plural(length, ['ДЕНЬ', 'ДНЯ', 'ДНЕЙ'])}
        </text>
        <text className="tick" x={cx} y={cy + 8} textAnchor="middle" fill="var(--ink-4)">
          ПОТЯНИТЕ, ЧТОБЫ ВРАЩАТЬ
        </text>
      </svg>

      <div className="legend" style={{ justifyContent: 'center', marginTop: 4 }}>
        {segments.map((s) => (
          <button
            key={s.key + s.from}
            type="button"
            className="legend-item"
            onClick={() => onPick(s.from)}
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            <span className="swatch" style={{ background: PHASE_COLORS[s.key].bright }} />
            {PHASE_COLORS[s.key].label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Month calendar
// ---------------------------------------------------------------------------

function dayTone(
  date: ISODate,
  log: DayLog | undefined,
  prediction: Prediction,
): { bg: string; border?: string; dot?: string } {
  const flow = log?.flow ?? 0;
  if (flow >= Flow.Spotting) {
    return { bg: rgba(FLOW_COLORS[flow], 0.28), border: rgba(FLOW_COLORS[flow], 0.75) };
  }

  const inPredictedPeriod =
    date >= prediction.nextPeriod.date && date <= prediction.nextPeriodEnd;
  if (inPredictedPeriod) {
    return { bg: rgba(PHASE_COLORS.menstrual.bright, 0.1), border: rgba(PHASE_COLORS.menstrual.bright, 0.42) };
  }
  if (date === prediction.ovulation.date) {
    return { bg: rgba(PHASE_COLORS.ovulation.bright, 0.16), border: rgba(PHASE_COLORS.ovulation.bright, 0.6) };
  }
  if (date >= prediction.fertileWindow.start && date <= prediction.fertileWindow.end) {
    return { bg: rgba(PHASE_COLORS.fertile.bright, 0.1) };
  }
  return { bg: 'rgba(255,255,255,0.022)' };
}

function MonthGrid({
  month,
  prediction,
  onPick,
}: {
  month: ISODate;
  prediction: Prediction;
  onPick: (d: ISODate) => void;
}) {
  const { logFor, settings } = useStore();
  const first = startOfMonth(month);
  const total = daysInMonth(month);
  const weekStart = settings.weekStart;
  const lead = (weekday(first) - weekStart + 7) % 7;
  const heads = weekStart === 1 ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  const cells: (ISODate | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => addDays(first, i)),
  ];

  return (
    <div>
      <div className="cal-grid" style={{ marginBottom: 2 }}>
        {heads.map((h, i) => (
          <div className="cal-head" key={i}>
            {h}
          </div>
        ))}
      </div>
      <div className="cal-grid">
        {cells.map((date, i) => {
          if (!date) return <div key={`pad-${i}`} />;
          const log = logFor(date);
          const has = !!log.flow || !!Object.keys(log.symptoms ?? {}).length;
          const tone = dayTone(date, has ? log : undefined, prediction);
          const isToday = date === prediction.today;
          const future = date > prediction.today;
          return (
            <motion.button
              type="button"
              key={date}
              className={`cal-day${isToday ? ' today' : ''}${future ? ' outside' : ''}`}
              style={{ background: tone.bg, borderColor: tone.border ?? 'transparent' }}
              onClick={() => onPick(date)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(i * 0.006, 0.35), duration: 0.3 }}
              aria-label={`${formatShort(date)}${has ? ', есть отметки' : ''}`}
            >
              {Number(date.slice(8, 10))}
              {Object.keys(log.symptoms ?? {}).length ? (
                <span className="cal-dot" style={{ background: 'var(--ink-2)' }} />
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function WheelView({
  prediction,
  onPickDate,
}: {
  prediction: Prediction;
  onPickDate: (d: ISODate) => void;
}) {
  const [month, setMonth] = useState<ISODate>(() => startOfMonth(prediction.today));

  return (
    <>
      <Card delay={0.05}>
        <CardHead title="Этот цикл" aside={`циклов в истории: ${prediction.stats.n}`} />
        <OrbitalWheel
          prediction={prediction}
          onPick={(cycleDay) =>
            onPickDate(addDays(prediction.today, cycleDay - (prediction.cycleDay ?? 1)))
          }
        />
      </Card>

      <Card delay={0.12}>
        <div className="card-head">
          <h2 className="h2">
            {monthName(month)} <span className="num" style={{ color: 'var(--ink-3)' }}>{month.slice(0, 4)}</span>
          </h2>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className="btn ghost"
              style={{ padding: '6px 11px' }}
              onClick={() => setMonth((m) => addMonths(m, -1))}
              aria-label="Предыдущий месяц"
            >
              ←
            </button>
            <button
              type="button"
              className="btn ghost"
              style={{ padding: '6px 11px' }}
              onClick={() => setMonth((m) => addMonths(m, 1))}
              aria-label="Следующий месяц"
            >
              →
            </button>
          </div>
        </div>
        <MonthGrid month={month} prediction={prediction} onPick={onPickDate} />
        <div className="legend" style={{ marginTop: 16 }}>
          <span className="legend-item">
            <span className="swatch" style={{ background: FLOW_COLORS[3] }} />
            Отмеченные выделения
          </span>
          <span className="legend-item">
            <span
              className="swatch"
              style={{ background: rgba(PHASE_COLORS.menstrual.bright, 0.22), border: `1px solid ${rgba(PHASE_COLORS.menstrual.bright, 0.5)}` }}
            />
            Прогноз
          </span>
          <span className="legend-item">
            <span className="swatch" style={{ background: rgba(PHASE_COLORS.fertile.bright, 0.28) }} />
            Фертильность
          </span>
          <span className="legend-item">
            <span className="swatch" style={{ background: PHASE_COLORS.ovulation.bright }} />
            Овуляция
          </span>
        </div>
      </Card>
    </>
  );
}
