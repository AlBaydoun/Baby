import { motion, useReducedMotion } from 'motion/react';
import { useId, useMemo } from 'react';
import { diffDays, type Prediction } from '@selene/core';
import { PHASE_COLORS, rgba } from './theme';

interface Segment {
  from: number; // cycle day, 1-indexed, inclusive
  to: number; // exclusive
  key: keyof typeof PHASE_COLORS;
}

/** Split the predicted cycle into its coloured phases. */
export function phaseSegments(prediction: Prediction): { segments: Segment[]; length: number; ovDay: number } {
  const length = Math.max(
    diffDays(prediction.today, prediction.nextPeriod.date) + (prediction.cycleDay ?? 1),
    16,
  );
  const bleed = Math.max(2, Math.round(prediction.stats.meanBleedDays));
  const ovDay = Math.min(
    Math.max(diffDays(prediction.today, prediction.ovulation.date) + (prediction.cycleDay ?? 1), 6),
    length - 5,
  );

  const segments: Segment[] = ([
    { from: 1, to: bleed + 1, key: 'menstrual' },
    { from: bleed + 1, to: Math.max(ovDay - 5, bleed + 1), key: 'follicular' },
    { from: Math.max(ovDay - 5, bleed + 1), to: ovDay, key: 'fertile' },
    { from: ovDay, to: ovDay + 1, key: 'ovulation' },
    { from: ovDay + 1, to: length + 1, key: 'luteal' },
  ] as Segment[]).filter((s) => s.to > s.from);

  return { segments, length, ovDay };
}

/**
 * The hero ring: one full turn is one predicted cycle.
 *
 * The band from `earliest` to `latest` is drawn as a soft gradient rather than
 * a hard edge — the ring should never imply the model knows the exact day when
 * it doesn't.
 */
export function CycleRing({
  prediction,
  size = 300,
  children,
}: {
  prediction: Prediction;
  size?: number;
  children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const gid = useId();
  const { segments, length } = useMemo(() => phaseSegments(prediction), [prediction]);

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;
  const stroke = size * 0.035;

  const angleFor = (day: number) => ((day - 1) / length) * Math.PI * 2 - Math.PI / 2;
  const point = (day: number, radius = r) => [
    cx + Math.cos(angleFor(day)) * radius,
    cy + Math.sin(angleFor(day)) * radius,
  ];

  const arcPath = (from: number, to: number, radius = r) => {
    const [x0, y0] = point(from, radius);
    const [x1, y1] = point(to, radius);
    const large = (to - from) / length > 0.5 ? 1 : 0;
    return `M ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1}`;
  };

  const cycleDay = prediction.cycleDay ?? 1;
  const [tx, ty] = point(cycleDay);

  // The uncertainty band for the next period, expressed in cycle-day space.
  const lateBy = diffDays(prediction.today, prediction.nextPeriod.latest);
  const earlyBy = diffDays(prediction.today, prediction.nextPeriod.earliest);
  const bandFrom = cycleDay + earlyBy;
  const bandTo = Math.min(cycleDay + lateBy, length + 1);

  return (
    <div className="hero-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${gid}-band`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={rgba(PHASE_COLORS.menstrual.bright, 0)} />
            <stop offset="50%" stopColor={rgba(PHASE_COLORS.menstrual.bright, 0.85)} />
            <stop offset="100%" stopColor={rgba(PHASE_COLORS.menstrual.bright, 0)} />
          </linearGradient>
          <filter id={`${gid}-glow`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation={size * 0.018} result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* track */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />

        {/* phase arcs */}
        {segments.map((s, i) => (
          <motion.path
            key={s.key + s.from}
            d={arcPath(s.from, s.to)}
            fill="none"
            stroke={PHASE_COLORS[s.key].bright}
            strokeWidth={stroke}
            strokeLinecap="butt"
            opacity={0.5}
            initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}

        {/* Elapsed progress, on its own inner track. Drawn thin and inset so
            it reports position without painting over the phase structure. */}
        <motion.path
          d={arcPath(1, Math.max(cycleDay, 1.01), r - stroke * 0.92)}
          fill="none"
          stroke={PHASE_COLORS[prediction.phase].bright}
          strokeWidth={stroke * 0.34}
          strokeLinecap="round"
          filter={`url(#${gid}-glow)`}
          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* predicted period window */}
        {bandTo > bandFrom ? (
          <motion.path
            d={arcPath(bandFrom, bandTo, r + stroke * 0.95)}
            fill="none"
            stroke={`url(#${gid}-band)`}
            strokeWidth={stroke * 0.5}
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.9 }}
          />
        ) : null}

        {/* today marker */}
        <motion.g
          initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 1.1 }}
          style={{ transformOrigin: `${tx}px ${ty}px` }}
        >
          <circle cx={tx} cy={ty} r={size * 0.036} fill="var(--ground)" opacity={0.9} />
          <circle
            cx={tx}
            cy={ty}
            r={size * 0.024}
            fill="#fff"
            filter={`url(#${gid}-glow)`}
          />
          <circle cx={tx} cy={ty} r={size * 0.024} fill={PHASE_COLORS[prediction.phase].bright} opacity={0.55} />
          {!reduced ? (
            <motion.circle
              cx={tx}
              cy={ty}
              r={size * 0.022}
              fill="none"
              stroke={PHASE_COLORS[prediction.phase].bright}
              strokeWidth={1.2}
              animate={{ r: [size * 0.022, size * 0.06], opacity: [0.7, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
            />
          ) : null}
        </motion.g>
      </svg>
      <div className="hero-inner">{children}</div>
    </div>
  );
}
