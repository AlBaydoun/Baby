import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import {
  addDays,
  diffDays,
  formatShort,
  hormoneLevels,
  type Cycle,
  type FertilityDay,
  type ISODate,
  type PredictedEvent,
  type SymptomModel,
} from '@selene/core';
import { PHASE_COLORS, rgba } from './theme';

/** Catmull-Rom through the points, emitted as a cubic path. */
export function smoothPath(pts: [number, number][], tension = 0.5): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

function DrawPath({
  d,
  stroke,
  width = 2,
  delay = 0,
  dash,
  fill = 'none',
  opacity = 1,
}: {
  d: string;
  stroke: string;
  width?: number;
  delay?: number;
  dash?: string;
  fill?: string;
  opacity?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.path
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
      opacity={opacity}
      initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}

// ---------------------------------------------------------------------------
// Cycle length history
// ---------------------------------------------------------------------------

/**
 * Every completed cycle as a column, against the recency-weighted mean and a
 * ±1 SD band. Suspect cycles are drawn hollow rather than hidden — a gap in
 * the record is information too.
 */
export function CycleHistory({
  cycles,
  mean,
  sd,
}: {
  cycles: Cycle[];
  mean: number;
  sd: number;
}) {
  const done = cycles.filter((c) => c.length !== undefined).slice(-14);
  if (done.length < 2) return null;

  const W = 320;
  const H = 132;
  const padL = 26;
  const padB = 20;
  const padT = 8;

  const lengths = done.map((c) => c.length!);
  const lo = Math.min(...lengths, mean - sd * 2) - 2;
  const hi = Math.max(...lengths, mean + sd * 2) + 2;
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const bw = (W - padL - 6) / done.length;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cycle length history">
      {/* ±1 SD band around the working mean */}
      <rect
        x={padL}
        y={y(mean + sd)}
        width={W - padL - 6}
        height={Math.max(y(mean - sd) - y(mean + sd), 1)}
        fill={rgba('#8B7BFF', 0.09)}
        rx={4}
      />
      <line
        x1={padL}
        x2={W - 6}
        y1={y(mean)}
        y2={y(mean)}
        stroke="#8B7BFF"
        strokeWidth={1}
        strokeDasharray="3 4"
        opacity={0.7}
      />
      <text className="tick" x={2} y={y(mean) + 3}>
        {mean.toFixed(1)}
      </text>

      {done.map((c, i) => {
        const v = c.length!;
        const x = padL + i * bw + bw * 0.18;
        const w = bw * 0.64;
        const top = y(v);
        const color = c.suspect ? 'var(--ink-4)' : PHASE_COLORS.luteal.bright;
        return (
          <g key={c.start}>
            <motion.rect
              x={x}
              width={w}
              rx={3}
              initial={{ height: 0, y: H - padB }}
              animate={{ height: Math.max(H - padB - top, 2), y: top }}
              transition={{ delay: 0.05 + i * 0.035, type: 'spring', stiffness: 180, damping: 22 }}
              fill={c.suspect ? 'none' : color}
              stroke={c.suspect ? color : 'none'}
              strokeDasharray={c.suspect ? '2 2' : undefined}
              opacity={c.suspect ? 0.8 : 0.55 + (i / done.length) * 0.45}
            />
            {i === done.length - 1 ? (
              <text className="tick" x={x + w / 2} y={top - 5} textAnchor="middle" fill="var(--ink-2)">
                {v}
              </text>
            ) : null}
          </g>
        );
      })}
      <text className="tick" x={padL} y={H - 6}>
        {formatShort(done[0].start)}
      </text>
      <text className="tick" x={W - 6} y={H - 6} textAnchor="end">
        {formatShort(done[done.length - 1].start)}
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Predictive distribution
// ---------------------------------------------------------------------------

/**
 * The actual posterior over the next period's start date.
 *
 * This is the chart that makes the app honest: a single predicted date is a
 * lie of omission, and showing the distribution makes the width of what the
 * model knows visible at a glance.
 */
export function PredictionPmf({ event, today }: { event: PredictedEvent; today: ISODate }) {
  const W = 320;
  const H = 116;
  const padB = 24;
  const padT = 10;

  const startOff = Math.max(event.pmf.offset, 0);
  const bars: { off: number; p: number }[] = [];
  for (let i = 0; i < event.pmf.p.length; i++) {
    const off = i + event.pmf.offset;
    if (off < startOff || off > startOff + 34) continue;
    bars.push({ off, p: event.pmf.p[i] });
  }
  if (!bars.length) return null;

  const maxP = Math.max(...bars.map((b) => b.p));
  const bw = W / bars.length;
  const loOff = diffDays(today, event.earliest);
  const hiOff = diffDays(today, event.latest);
  const modeOff = diffDays(today, event.date);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Probability the next period starts on each day">
      <rect
        x={((loOff - bars[0].off) / bars.length) * W}
        y={padT - 4}
        width={((hiOff - loOff + 1) / bars.length) * W}
        height={H - padB - padT + 6}
        fill={rgba(PHASE_COLORS.menstrual.bright, 0.08)}
        rx={5}
      />
      {bars.map((b, i) => {
        const h = (b.p / maxP) * (H - padB - padT);
        const inside = b.off >= loOff && b.off <= hiOff;
        const isMode = b.off === modeOff;
        return (
          <motion.rect
            key={b.off}
            x={i * bw + bw * 0.14}
            width={bw * 0.72}
            rx={2}
            initial={{ height: 0, y: H - padB }}
            animate={{ height: Math.max(h, 1.5), y: H - padB - Math.max(h, 1.5) }}
            transition={{ delay: 0.12 + i * 0.012, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            fill={isMode ? PHASE_COLORS.menstrual.bright : inside ? rgba(PHASE_COLORS.menstrual.bright, 0.62) : 'var(--surface-3)'}
          />
        );
      })}
      <line x1={0} x2={W} y1={H - padB} y2={H - padB} stroke="var(--hairline)" strokeWidth={1} />
      <text className="tick" x={0} y={H - 8}>
        {formatShort(addDays(today, bars[0].off))}
      </text>
      <text
        className="tick"
        x={((modeOff - bars[0].off + 0.5) / bars.length) * W}
        y={H - 8}
        textAnchor="middle"
        fill={PHASE_COLORS.menstrual.bright}
      >
        {formatShort(event.date)}
      </text>
      <text className="tick" x={W} y={H - 8} textAnchor="end">
        {formatShort(addDays(today, bars[bars.length - 1].off))}
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Hormones
// ---------------------------------------------------------------------------

const HORMONES = [
  { key: 'estrogen', label: 'Estrogen', color: '#37E0B0' },
  { key: 'progesterone', label: 'Progesterone', color: '#7B9BFF' },
  { key: 'lh', label: 'LH', color: '#FFC94D' },
  { key: 'fsh', label: 'FSH', color: '#B07BFF' },
] as const;

/**
 * Modelled hormone curves across the cycle, scaled to this person's own
 * predicted ovulation day and length. Illustrative — labelled as such in the
 * UI, and nothing in the engine consumes them.
 */
export function HormoneCurves({
  cycleDay,
  ovulationDay,
  length,
  bleedDays,
}: {
  cycleDay: number;
  ovulationDay: number;
  length: number;
  bleedDays: number;
}) {
  const W = 320;
  const H = 128;
  const padB = 18;
  const padT = 10;
  const gid = useId();

  const series = HORMONES.map((h) => {
    const pts: [number, number][] = [];
    for (let d = 1; d <= length; d++) {
      const levels = hormoneLevels(d, ovulationDay, length, bleedDays);
      const v = levels[h.key];
      pts.push([((d - 1) / (length - 1)) * W, padT + (1 - v) * (H - padT - padB)]);
    }
    return { ...h, d: smoothPath(pts, 0.4) };
  });

  const todayX = ((cycleDay - 1) / Math.max(length - 1, 1)) * W;
  const ovX = ((ovulationDay - 1) / Math.max(length - 1, 1)) * W;

  return (
    <div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Modelled hormone levels across the cycle">
        <defs>
          <linearGradient id={`${gid}-menses`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={rgba(PHASE_COLORS.menstrual.bright, 0.22)} />
            <stop offset="100%" stopColor={rgba(PHASE_COLORS.menstrual.bright, 0.02)} />
          </linearGradient>
        </defs>
        <rect x={0} y={padT - 6} width={(bleedDays / length) * W} height={H - padT - padB + 6} fill={`url(#${gid}-menses)`} />
        <line x1={ovX} x2={ovX} y1={padT - 6} y2={H - padB} stroke={PHASE_COLORS.ovulation.bright} strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
        <text className="tick" x={ovX + 4} y={padT + 2} fill={PHASE_COLORS.ovulation.bright}>
          OV
        </text>
        {series.map((s, i) => (
          <DrawPath key={s.key} d={s.d} stroke={s.color} width={1.8} delay={0.1 + i * 0.12} opacity={0.92} />
        ))}
        <line x1={todayX} x2={todayX} y1={padT - 6} y2={H - padB} stroke="var(--ink)" strokeWidth={1.2} />
        <circle cx={todayX} cy={padT - 6} r={2.6} fill="var(--ink)" />
        <line x1={0} x2={W} y1={H - padB} y2={H - padB} stroke="var(--hairline)" />
        <text className="tick" x={0} y={H - 5}>
          DAY 1
        </text>
        <text className="tick" x={W} y={H - 5} textAnchor="end">
          DAY {length}
        </text>
      </svg>
      <div className="legend" style={{ marginTop: 10 }}>
        {HORMONES.map((h) => (
          <span className="legend-item" key={h.key}>
            <span className="swatch" style={{ background: h.color }} />
            {h.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fertility
// ---------------------------------------------------------------------------

export function FertilityStrip({ days, today }: { days: FertilityDay[]; today: ISODate }) {
  const window = days.slice(0, 32);
  const max = Math.max(...window.map((d) => d.pConception), 0.0001);
  const W = 320;
  const H = 78;
  const bw = W / window.length;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Estimated chance of conception by day">
      {window.map((d, i) => {
        const h = (d.pConception / max) * (H - 22);
        const isPeak = d.pConception === max;
        return (
          <motion.rect
            key={d.date}
            x={i * bw + bw * 0.16}
            width={bw * 0.68}
            rx={2}
            initial={{ height: 0, y: H - 18 }}
            animate={{ height: Math.max(h, 1.2), y: H - 18 - Math.max(h, 1.2) }}
            transition={{ delay: 0.1 + i * 0.012, duration: 0.45 }}
            fill={isPeak ? PHASE_COLORS.ovulation.bright : rgba(PHASE_COLORS.fertile.bright, 0.5 + 0.5 * (d.pConception / max))}
          />
        );
      })}
      <line x1={0} x2={W} y1={H - 18} y2={H - 18} stroke="var(--hairline)" />
      <text className="tick" x={0} y={H - 5}>
        {formatShort(today)}
      </text>
      <text className="tick" x={W} y={H - 5} textAnchor="end">
        {formatShort(window[window.length - 1].date)}
      </text>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Symptom timing — the radial signature
// ---------------------------------------------------------------------------

/**
 * A symptom's learned probability laid around a ring, one spoke per cycle day.
 *
 * The ring is the right frame here precisely because the cycle is a loop:
 * premenstrual symptoms cluster next to day 1 rather than falling off the
 * right-hand edge of a bar chart, which is what they actually do.
 */
export function SymptomRing({
  models,
  length,
  size = 260,
}: {
  models: SymptomModel[];
  length: number;
  size?: number;
}) {
  const reduced = useReducedMotion();
  const cx = size / 2;
  const cy = size / 2;
  const rIn = size * 0.2;
  const rOut = size * 0.46;
  const shown = models.slice(0, 6);
  const band = (rOut - rIn) / Math.max(shown.length, 1);

  const arc = (i: number, day: number, p: number) => {
    const a0 = ((day - 1) / length) * Math.PI * 2 - Math.PI / 2;
    const a1 = (day / length) * Math.PI * 2 - Math.PI / 2;
    const r0 = rIn + i * band + 1;
    const r1 = r0 + band * Math.max(p, 0.03) - 1;
    const x0 = cx + Math.cos(a0) * r0;
    const y0 = cy + Math.sin(a0) * r0;
    const x1 = cx + Math.cos(a1) * r0;
    const y1 = cy + Math.sin(a1) * r0;
    const x2 = cx + Math.cos(a1) * r1;
    const y2 = cy + Math.sin(a1) * r1;
    const x3 = cx + Math.cos(a0) * r1;
    const y3 = cy + Math.sin(a0) * r1;
    return `M ${x0} ${y0} A ${r0} ${r0} 0 0 1 ${x1} ${y1} L ${x2} ${y2} A ${r1} ${r1} 0 0 0 ${x3} ${y3} Z`;
  };

  const palette = [
    PHASE_COLORS.menstrual.bright,
    PHASE_COLORS.follicular.bright,
    PHASE_COLORS.fertile.bright,
    PHASE_COLORS.ovulation.bright,
    PHASE_COLORS.luteal.bright,
    '#FF8A6B',
  ];

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Learned symptom probability by cycle day"
      style={{ maxWidth: size, margin: '0 auto' }}
    >
      {[...Array(length)].map((_, d) => {
        const a = (d / length) * Math.PI * 2 - Math.PI / 2;
        const major = (d + 1) % 7 === 1;
        return (
          <line
            key={d}
            x1={cx + Math.cos(a) * rIn}
            y1={cy + Math.sin(a) * rIn}
            x2={cx + Math.cos(a) * (rOut + (major ? 7 : 3))}
            y2={cy + Math.sin(a) * (rOut + (major ? 7 : 3))}
            stroke="var(--hairline)"
            strokeWidth={major ? 1 : 0.5}
            opacity={major ? 0.8 : 0.4}
          />
        );
      })}

      {shown.map((m, i) =>
        m.byCycleDay.slice(0, length).map((p, d) => (
          <motion.path
            key={`${m.symptomId}-${d}`}
            d={arc(i, d + 1, p)}
            fill={palette[i % palette.length]}
            initial={reduced ? { opacity: 0.9 } : { opacity: 0 }}
            animate={{ opacity: 0.28 + p * 0.72 }}
            transition={{ delay: 0.2 + i * 0.06 + d * 0.004, duration: 0.4 }}
          />
        )),
      )}

      {[1, 8, 15, 22].filter((d) => d <= length).map((d) => {
        const a = ((d - 1) / length) * Math.PI * 2 - Math.PI / 2;
        return (
          <text
            key={d}
            className="tick"
            x={cx + Math.cos(a) * (rOut + 16)}
            y={cy + Math.sin(a) * (rOut + 16) + 3}
            textAnchor="middle"
          >
            {d}
          </text>
        );
      })}
      <circle cx={cx} cy={cy} r={rIn - 6} fill="none" stroke="var(--hairline)" strokeWidth={1} />
      <text className="tick" x={cx} y={cy - 2} textAnchor="middle" fill="var(--ink-3)">
        CYCLE
      </text>
      <text className="tick" x={cx} y={cy + 9} textAnchor="middle" fill="var(--ink-3)">
        DAY
      </text>
    </svg>
  );
}
