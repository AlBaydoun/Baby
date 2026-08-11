import { addDays, diffDays } from './date';
import { clamp, gaussian, mulberry32 } from './stats';
import { Flow } from './types';
import type { DayLog, Intensity, ISODate, Mucus } from './types';

/**
 * A synthetic but behaviourally realistic history, used for the demo mode and
 * for tests.
 *
 * The generator picks a hidden ovulation day per cycle, derives the cycle
 * length from it plus a luteal phase, and then emits symptoms anchored to
 * either the period start or the *next* period start. That second group is the
 * whole point: it produces data where the symptom model has something real to
 * learn, and where a naive calendar average genuinely does worse than the
 * engine.
 */
export interface DemoOptions {
  /** Number of past cycles to generate. */
  cycles?: number;
  /** Mean cycle length. */
  meanLength?: number;
  /** Cycle-to-cycle variability, in days. */
  sd?: number;
  /** Days added to cycle length per cycle, to simulate drift. */
  trend?: number;
  seed?: number;
  /** Fraction of days the user forgets to log. */
  missRate?: number;
  /** Include BBT / LH / mucus tracking. */
  fertilitySigns?: boolean;
}

type Anchor = 'onset' | 'premenstrual';

interface SymptomRule {
  id: string;
  anchor: Anchor;
  /** Days from the anchor (0 = anchor day) where the symptom is centred. */
  center: number;
  spread: number;
  /** Peak probability. */
  peak: number;
  intensity: [number, number];
}

const RULES: SymptomRule[] = [
  // Period-anchored.
  { id: 'cramps', anchor: 'onset', center: 1, spread: 1.1, peak: 0.92, intensity: [2, 3] },
  { id: 'fatigue', anchor: 'onset', center: 1, spread: 1.6, peak: 0.7, intensity: [1, 3] },
  { id: 'backache', anchor: 'onset', center: 1, spread: 1.2, peak: 0.5, intensity: [1, 2] },
  { id: 'low_mood', anchor: 'onset', center: 0, spread: 1.4, peak: 0.42, intensity: [1, 2] },
  { id: 'calm', anchor: 'onset', center: 8, spread: 3.0, peak: 0.5, intensity: [1, 2] },
  { id: 'high_energy', anchor: 'onset', center: 10, spread: 3.2, peak: 0.62, intensity: [2, 3] },
  { id: 'clear_skin', anchor: 'onset', center: 11, spread: 3.0, peak: 0.4, intensity: [1, 2] },
  { id: 'confident', anchor: 'onset', center: 12, spread: 3.4, peak: 0.45, intensity: [1, 3] },
  { id: 'social', anchor: 'onset', center: 13, spread: 3.0, peak: 0.38, intensity: [1, 2] },

  // Premenstrual — anchored to the *next* period start.
  { id: 'breast_tenderness', anchor: 'premenstrual', center: 5, spread: 2.2, peak: 0.82, intensity: [1, 3] },
  { id: 'bloating', anchor: 'premenstrual', center: 3, spread: 1.9, peak: 0.86, intensity: [1, 3] },
  { id: 'irritable', anchor: 'premenstrual', center: 3, spread: 1.7, peak: 0.74, intensity: [1, 3] },
  { id: 'craving_sweet', anchor: 'premenstrual', center: 4, spread: 2.1, peak: 0.68, intensity: [1, 2] },
  { id: 'acne', anchor: 'premenstrual', center: 4, spread: 2.4, peak: 0.55, intensity: [1, 2] },
  { id: 'headache', anchor: 'premenstrual', center: 2, spread: 1.5, peak: 0.5, intensity: [1, 3] },
  { id: 'insomnia', anchor: 'premenstrual', center: 2, spread: 1.6, peak: 0.4, intensity: [1, 2] },
  { id: 'anxious', anchor: 'premenstrual', center: 2, spread: 1.8, peak: 0.42, intensity: [1, 2] },
  { id: 'water_retention', anchor: 'premenstrual', center: 3, spread: 2.0, peak: 0.36, intensity: [1, 2] },
];

const OVULATION_RULES: { id: string; center: number; spread: number; peak: number; intensity: [number, number] }[] = [
  { id: 'ovulation_pain', center: 0, spread: 0.9, peak: 0.5, intensity: [1, 2] },
  { id: 'discharge_increase', center: -1, spread: 1.6, peak: 0.8, intensity: [1, 3] },
  { id: 'libido_high', center: -1, spread: 2.0, peak: 0.7, intensity: [2, 3] },
];

function bell(d: number, center: number, spread: number, peak: number): number {
  return peak * Math.exp(-((d - center) ** 2) / (2 * spread * spread));
}

function pickIntensity(rand: () => number, range: [number, number]): Intensity {
  const [lo, hi] = range;
  return clamp(Math.round(lo + rand() * (hi - lo)), 1, 3) as Intensity;
}

/** Generate a demo history ending on `today`. */
export function generateDemoLogs(today: ISODate, options: DemoOptions = {}): DayLog[] {
  const {
    cycles = 9,
    meanLength = 29,
    sd = 2.0,
    trend = 0.08,
    seed = 20260811,
    missRate = 0.08,
    fertilitySigns = true,
  } = options;

  const rand = mulberry32(seed);

  // Build cycle lengths first, then walk backwards from today so the history
  // ends mid-cycle at a realistic point.
  const lengths: number[] = [];
  for (let i = 0; i < cycles; i++) {
    const drift = trend * (i - cycles / 2);
    let L = Math.round(gaussian(rand, meanLength + drift, sd));
    // One deliberately odd cycle, so the robust estimators have something to
    // shrug off.
    if (i === Math.floor(cycles * 0.35)) L += 5;
    lengths.push(clamp(L, 21, 45));
  }

  const total = lengths.reduce((a, b) => a + b, 0);
  const partial = Math.round(clamp(gaussian(rand, meanLength * 0.62, 3), 4, meanLength - 3));
  const firstStart = addDays(today, -(total + partial));

  const logs: DayLog[] = [];
  let cursor: ISODate = firstStart;

  const emitCycle = (start: ISODate, length: number, isPartial: boolean, daysAvailable: number) => {
    const luteal = Math.round(clamp(gaussian(rand, 13.4, 0.9), 11, 15));
    const ovDay = clamp(length - luteal, 8, length - 9); // 1-indexed cycle day
    const bleedDays = Math.round(clamp(gaussian(rand, 4.8, 1.0), 3, 7));
    const span = isPartial ? daysAvailable : length;

    for (let d = 0; d < span; d++) {
      const date = addDays(start, d);
      const cycleDay = d + 1;
      if (rand() < missRate) continue; // forgot to log

      const log: DayLog = { date, symptoms: {} };

      // ---- flow
      if (cycleDay <= bleedDays) {
        const shape = [Flow.Medium, Flow.Heavy, Flow.Heavy, Flow.Medium, Flow.Light, Flow.Spotting, Flow.Spotting];
        log.flow = shape[Math.min(cycleDay - 1, shape.length - 1)];
      } else {
        log.flow = Flow.None;
      }

      // ---- symptoms
      const daysBefore = length - d; // only meaningful for complete cycles
      for (const rule of RULES) {
        const dist = rule.anchor === 'onset' ? cycleDay : daysBefore;
        if (rule.anchor === 'premenstrual' && isPartial) {
          // In the in-progress cycle we don't know the true end; use the
          // expected one so the tail of the demo still looks alive.
          const expected = Math.round(meanLength);
          const est = expected - d;
          const p = bell(est, rule.center, rule.spread, rule.peak);
          if (rand() < p) log.symptoms![rule.id] = pickIntensity(rand, rule.intensity);
          continue;
        }
        const p = bell(dist, rule.center, rule.spread, rule.peak);
        if (p > 0.01 && rand() < p) log.symptoms![rule.id] = pickIntensity(rand, rule.intensity);
      }
      for (const rule of OVULATION_RULES) {
        const p = bell(cycleDay - ovDay, rule.center, rule.spread, rule.peak);
        if (p > 0.01 && rand() < p) log.symptoms![rule.id] = pickIntensity(rand, rule.intensity);
      }

      // ---- fertility signs
      if (fertilitySigns) {
        const postOv = cycleDay > ovDay;
        const base = postOv ? 36.72 : 36.38;
        log.bbt = Math.round((base + gaussian(rand, 0, 0.055)) * 100) / 100;
        if (cycleDay === ovDay - 1) log.lh = 'positive';
        else if (cycleDay >= ovDay - 5 && cycleDay <= ovDay + 2) log.lh = 'negative';

        let mucus: Mucus = 'dry';
        const rel = cycleDay - ovDay;
        // Mucus builds toward ovulation and dries up sharply after it, as
        // progesterone takes over — the peak (last slippery day) is the signal.
        if (cycleDay <= bleedDays) mucus = 'sticky';
        else if (rel < -6) mucus = 'dry';
        else if (rel < -4) mucus = 'sticky';
        else if (rel < -2) mucus = 'creamy';
        else if (rel < -1) mucus = 'watery';
        else if (rel <= 0) mucus = 'eggwhite';
        else if (rel <= 2) mucus = 'sticky';
        else mucus = 'dry';
        log.mucus = mucus;
      }

      // ---- mood, energy, sleep
      const premenstrualPull = isPartial ? 0 : clamp((14 - daysBefore) / 14, 0, 1);
      const follicularLift = clamp(1 - Math.abs(cycleDay - ovDay) / 12, 0, 1);
      const moodScore = gaussian(rand, follicularLift * 1.2 - premenstrualPull * 1.4, 0.7);
      log.mood = clamp(Math.round(moodScore), -2, 2) as DayLog['mood'];
      log.energy = clamp(
        Math.round(3 + follicularLift * 1.3 - premenstrualPull * 1.2 + gaussian(rand, 0, 0.6)),
        1,
        5,
      ) as DayLog['energy'];
      log.sleepHours = Math.round(clamp(gaussian(rand, 7.3 - premenstrualPull * 0.7, 0.8), 3.5, 10) * 10) / 10;

      if ((log.flow ?? 0) === Flow.None && rand() < 0.16) {
        log.sex = { occurred: true, protected: rand() < 0.4 };
      }

      logs.push(log);
    }
  };

  for (let i = 0; i < lengths.length; i++) {
    emitCycle(cursor, lengths[i], false, lengths[i]);
    cursor = addDays(cursor, lengths[i]);
  }
  // Trailing in-progress cycle, up to and including today.
  emitCycle(cursor, Math.round(meanLength), true, diffDays(cursor, today) + 1);

  return logs;
}
