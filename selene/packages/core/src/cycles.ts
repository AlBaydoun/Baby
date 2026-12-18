import { addDays, diffDays, rangeDates } from './date';
import { clamp, mean, median, robustLocation, recencyWeights, stdev, weightedSlope } from './stats';
import { Flow } from './types';
import type { Cycle, CycleStats, DayLog, ISODate, OvulationSource } from './types';

/** Cycles outside this range are almost certainly a logging gap, not biology. */
export const MIN_PLAUSIBLE_CYCLE = 15;
export const MAX_PLAUSIBLE_CYCLE = 90;

/** Population priors, used to shrink estimates when there's little data. */
export const PRIOR_MEAN = 28.5;
export const PRIOR_SD = 3.6;
export const PRIOR_LUTEAL = 13.5;
export const PRIOR_BLEED_DAYS = 4.6;

/** A gap of one non-bleeding day inside a period doesn't end the period. */
const MAX_BLEED_GAP = 1;

export function sortLogs(logs: readonly DayLog[]): DayLog[] {
  return [...logs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function indexLogs(logs: readonly DayLog[]): Map<ISODate, DayLog> {
  const m = new Map<ISODate, DayLog>();
  for (const l of logs) m.set(l.date, l);
  return m;
}

function isBleeding(log: DayLog | undefined): boolean {
  return !!log && typeof log.flow === 'number' && log.flow >= Flow.Spotting;
}

/**
 * Group logged bleeding days into menstruation episodes.
 *
 * Spotting *immediately before* a real flow counts as part of the period;
 * isolated spotting on its own does not start a cycle (mid-cycle spotting is
 * common and would otherwise shred the cycle history).
 */
export function findPeriodStarts(logs: readonly DayLog[]): ISODate[] {
  const sorted = sortLogs(logs).filter((l) => isBleeding(l));
  if (!sorted.length) return [];

  const episodes: DayLog[][] = [];
  let current: DayLog[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const gap = diffDays(sorted[i - 1].date, sorted[i].date);
    if (gap <= MAX_BLEED_GAP + 1) current.push(sorted[i]);
    else {
      episodes.push(current);
      current = [sorted[i]];
    }
  }
  episodes.push(current);

  const starts: ISODate[] = [];
  for (const ep of episodes) {
    const hasRealFlow = ep.some((d) => (d.flow ?? 0) >= Flow.Light);
    // Spotting-only episodes are noise unless they last long enough to be a
    // genuinely light period.
    if (!hasRealFlow && ep.length < 3) continue;
    starts.push(ep[0].date);
  }

  // Merge starts that are implausibly close together: a two-part period with a
  // long dry gap in the middle is one period, not two cycles.
  const merged: ISODate[] = [];
  for (const s of starts) {
    if (merged.length && diffDays(merged[merged.length - 1], s) < MIN_PLAUSIBLE_CYCLE) continue;
    merged.push(s);
  }
  return merged;
}

function countBleedDays(logs: Map<ISODate, DayLog>, start: ISODate, limit: number): number {
  let count = 0;
  let gap = 0;
  for (let i = 0; i < limit; i++) {
    const log = logs.get(addDays(start, i));
    if (isBleeding(log)) {
      count += 1 + gap;
      gap = 0;
    } else if (count > 0) {
      gap++;
      if (gap > MAX_BLEED_GAP) break;
    }
  }
  return count;
}

/**
 * Estimate ovulation within a cycle from whatever fertility signs exist.
 *
 * Each signal contributes an estimate with its own precision, then they're
 * fused by inverse-variance weighting. Returns undefined when there's nothing
 * to go on — the caller falls back to the luteal-phase model.
 */
export function detectOvulation(
  logs: Map<ISODate, DayLog>,
  start: ISODate,
  span: number,
  /**
   * True when `span` is "days observed so far" rather than a finished cycle.
   * A completed cycle must leave room for a luteal phase after ovulation; a
   * cycle still in progress must not, or ovulation detected near the most
   * recent logged day gets dragged backwards.
   */
  partial = false,
): { day: number; source: OvulationSource; sd: number } | undefined {
  const length = span;
  const days = rangeDates(start, addDays(start, length - 1));
  const estimates: { day: number; sd: number; source: OvulationSource }[] = [];

  // --- LH surge: ovulation follows a positive test by ~24-36h.
  for (let i = 0; i < days.length; i++) {
    if (logs.get(days[i])?.lh === 'positive') {
      estimates.push({ day: i + 2, sd: 1.0, source: 'lh' });
      break; // first positive of the cycle is the surge
    }
  }

  // --- BBT: the classic "3 over 6" rule. Progesterone raises waking
  // temperature by ~0.2-0.5°C after ovulation, so the last low day before a
  // sustained shift is the ovulation day.
  const temps = days.map((d) => logs.get(d)?.bbt);
  for (let i = 6; i < temps.length - 2; i++) {
    const prev = temps.slice(i - 6, i).filter((t): t is number => typeof t === 'number');
    const next = [temps[i], temps[i + 1], temps[i + 2]].filter(
      (t): t is number => typeof t === 'number',
    );
    if (prev.length < 4 || next.length < 3) continue;
    const baseline = Math.max(...prev);
    const rise = Math.min(...next) - baseline;
    if (rise >= 0.15) {
      estimates.push({ day: i, sd: 1.3, source: 'bbt' });
      break;
    }
  }

  // --- Cervical mucus: ovulation is within a day of the last "egg white" day.
  let lastPeak = -1;
  for (let i = 0; i < days.length; i++) {
    const m = logs.get(days[i])?.mucus;
    if (m === 'eggwhite' || m === 'watery') lastPeak = i;
  }
  if (lastPeak >= 0) estimates.push({ day: lastPeak + 1, sd: 2.0, source: 'mucus' });

  if (!estimates.length) return undefined;

  // Inverse-variance fusion.
  let num = 0;
  let den = 0;
  for (const e of estimates) {
    const w = 1 / (e.sd * e.sd);
    num += e.day * w;
    den += w;
  }
  const upper = partial ? length : Math.max(5, length - 5);
  const day = clamp(Math.round(num / den), 5, Math.max(5, upper));
  const sd = Math.sqrt(1 / den);
  const source: OvulationSource = estimates.length > 1 ? 'fusion' : estimates[0].source;
  return { day, source, sd };
}

/** Reconstruct the full cycle history from a set of day logs. */
export function buildCycles(logs: readonly DayLog[], today?: ISODate): Cycle[] {
  const index = indexLogs(logs);
  const starts = findPeriodStarts(logs);
  const cycles: Cycle[] = [];

  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    const nextStart = starts[i + 1];
    const length = nextStart ? diffDays(start, nextStart) : undefined;
    const span = length ?? (today ? Math.max(diffDays(start, today) + 1, 1) : 30);
    const bleedDays = countBleedDays(index, start, Math.min(span, 15));
    const ov = length ? detectOvulation(index, start, length) : undefined;
    cycles.push({
      start,
      nextStart,
      length,
      bleedDays,
      ovulationDay: ov?.day,
      ovulationSource: ov?.source,
      suspect:
        length !== undefined && (length < MIN_PLAUSIBLE_CYCLE || length > MAX_PLAUSIBLE_CYCLE),
    });
  }
  return cycles;
}

/** Completed cycles we're willing to learn from. */
export function usableCycles(cycles: readonly Cycle[]): Cycle[] {
  return cycles.filter((c) => c.length !== undefined && !c.suspect);
}

/**
 * Summary statistics over the cycle history.
 *
 * Every location estimate is recency-weighted and robust, and every one is
 * shrunk toward the population prior in proportion to how little data backs
 * it. With one logged cycle you get roughly the textbook 28 days; by six or
 * seven cycles the prior has essentially washed out.
 */
export function computeStats(cycles: readonly Cycle[]): CycleStats {
  const usable = usableCycles(cycles);
  const lengths = usable.map((c) => c.length!);
  const n = lengths.length;
  const w = recencyWeights(n, 0.87);

  const robust = n ? robustLocation(lengths, w) : PRIOR_MEAN;

  // Scale: blend the robust spread with the sample sd, then shrink to prior.
  let sd = PRIOR_SD;
  if (n >= 2) {
    const dev = lengths.map((x) => Math.abs(x - robust));
    const robustSd = 1.4826 * median(dev);
    const sampleSd = stdev(lengths);
    const blended = Math.max(0.6 * robustSd + 0.4 * sampleSd, 0.6);
    const ks = n / (n + 2);
    sd = ks * blended + (1 - ks) * PRIOR_SD;
  }

  // Shrinkage toward the population mean, weighted the proper Bayesian way:
  // within-person variance (sd²) against between-person variance (PRIOR_SD²).
  // Someone whose cycles land on 18 days five times running is *not* a noisy
  // 28-day person, and a flat `n / (n + k)` rule would insist otherwise.
  const tau2 = PRIOR_SD * PRIOR_SD;
  const sigma2 = Math.max(sd * sd, 0.25);
  const k = n ? (n * tau2) / (n * tau2 + sigma2) : 0;
  const meanLength = n ? k * robust + (1 - k) * PRIOR_MEAN : PRIOR_MEAN;

  const bleeds = cycles.map((c) => c.bleedDays).filter((b) => b > 0);
  const meanBleedDays = bleeds.length
    ? (bleeds.length / (bleeds.length + 2)) * median(bleeds) +
      (2 / (bleeds.length + 2)) * PRIOR_BLEED_DAYS
    : PRIOR_BLEED_DAYS;

  // Luteal phase from confirmed ovulations. It's the most stable part of the
  // cycle, so a personal estimate here sharpens every other prediction.
  const luteals = usable
    .filter((c) => c.ovulationDay !== undefined)
    .map((c) => c.length! - c.ovulationDay!);
  const lutealLength = luteals.length
    ? clamp(
        (luteals.length / (luteals.length + 2)) * robustLocation(luteals) +
          (2 / (luteals.length + 2)) * PRIOR_LUTEAL,
        9,
        17,
      )
    : PRIOR_LUTEAL;

  const trendPerCycle = n >= 4 ? clamp(weightedSlope(lengths, w), -3, 3) : 0;
  const cv = meanLength > 0 && n >= 2 ? sd / meanLength : PRIOR_SD / PRIOR_MEAN;

  // Regularity: driven by spread, then penalised for drift and for how few
  // cycles we have to go on.
  const spreadScore = clamp(1 - (sd - 1) / 8, 0, 1);
  const trendPenalty = clamp(Math.abs(trendPerCycle) / 3, 0, 0.35);
  const dataPenalty = n >= 6 ? 0 : (6 - n) * 0.035;
  const regularity = Math.round(clamp(spreadScore - trendPenalty - dataPenalty, 0, 1) * 100);

  return {
    n,
    meanLength,
    sdLength: sd,
    medianLength: n ? median(lengths) : PRIOR_MEAN,
    shortest: n ? Math.min(...lengths) : undefined,
    longest: n ? Math.max(...lengths) : undefined,
    meanBleedDays,
    lutealLength,
    trendPerCycle,
    cv,
    regularity,
  };
}

/** The cycle containing `date`, if any. */
export function cycleContaining(cycles: readonly Cycle[], date: ISODate): Cycle | undefined {
  for (let i = cycles.length - 1; i >= 0; i--) {
    const c = cycles[i];
    if (c.start <= date && (!c.nextStart || date < c.nextStart)) return c;
  }
  return undefined;
}

/** Cycle day (1-indexed) for `date`, or undefined if it precedes all logs. */
export function cycleDayFor(cycles: readonly Cycle[], date: ISODate): number | undefined {
  const c = cycleContaining(cycles, date);
  if (!c) return undefined;
  return diffDays(c.start, date) + 1;
}

/** Average of a numeric field across logs, ignoring blanks. */
export function averageOf(logs: readonly DayLog[], pick: (l: DayLog) => number | undefined): number {
  const vals = logs.map(pick).filter((v): v is number => typeof v === 'number');
  return vals.length ? mean(vals) : 0;
}
