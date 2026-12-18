import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Spring used for anything the user physically moved. */
export const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 } as const;
/** Softer spring for ambient/entering elements. */
export const SOFT = { type: 'spring', stiffness: 180, damping: 26 } as const;

export function Card({
  children,
  className = '',
  delay = 0,
  ...rest
}: { children: ReactNode; className?: string; delay?: number } & Record<string, unknown>) {
  return (
    <motion.section
      className={`card ${className}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.section>
  );
}

export function CardHead({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <header className="card-head">
      <h2 className="h2">{title}</h2>
      {aside ? <div className="small">{aside}</div> : null}
    </header>
  );
}

/**
 * Digits that count to their new value instead of snapping.
 *
 * Only worth it on the few numbers that carry the story — cycle day, days
 * until the next period. Everywhere else it's noise.
 */
export function NumberRoll({
  value,
  duration = 700,
  className = '',
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const raf = useRef(0);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    const b = value;
    if (a === b) return;
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // easeOutExpo — fast commitment, gentle landing.
      const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setShown(Math.round(a + (b - a) * e));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else from.current = b;
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration, reduced]);

  return <span className={className}>{shown}</span>;
}

export function Stat({
  label,
  value,
  unit,
  tone,
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: string;
}) {
  return (
    <div className="stat">
      <div className="stat-value" style={tone ? { color: tone } : undefined}>
        {value}
        {unit ? <span className="stat-unit">{unit}</span> : null}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  layoutId,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
}) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {value === o.value ? (
            <motion.span layoutId={layoutId} className="seg-pill" transition={SPRING} />
          ) : null}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  children,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
          />
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={reduced ? { opacity: 0, x: '-50%' } : { y: '100%', x: '-50%' }}
            animate={reduced ? { opacity: 1, x: '-50%' } : { y: 0, x: '-50%' }}
            exit={reduced ? { opacity: 0, x: '-50%' } : { y: '100%', x: '-50%' }}
            transition={reduced ? { duration: 0.2 } : { type: 'spring', stiffness: 320, damping: 36 }}
          >
            <div className="sheet-grip" />
            {children}
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/** A labelled horizontal meter. Used for hormones and probabilities. */
export function Meter({
  label,
  value,
  color,
  caption,
  delay = 0,
}: {
  label: string;
  value: number;
  color: string;
  caption?: string;
  delay?: number;
}) {
  return (
    <div style={{ display: 'grid', gap: 5 }}>
      <div className="row between">
        <span className="stat-label">{label}</span>
        <span className="num" style={{ fontSize: 11, color: 'var(--ink-3)' }}>
          {caption ?? `${Math.round(value * 100)}%`}
        </span>
      </div>
      <div
        style={{
          height: 5,
          borderRadius: 3,
          background: 'var(--surface-3)',
          overflow: 'hidden',
        }}
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.max(0.012, Math.min(1, value)) }}
          transition={{ ...SOFT, delay }}
          style={{
            height: '100%',
            borderRadius: 3,
            transformOrigin: 'left',
            background: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 55%, #fff))`,
            boxShadow: `0 0 12px ${color}66`,
          }}
        />
      </div>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 10, padding: '22px 4px', justifyItems: 'start' }}>
      <h3 className="h2">{title}</h3>
      <p className="body">{body}</p>
      {action}
    </div>
  );
}
