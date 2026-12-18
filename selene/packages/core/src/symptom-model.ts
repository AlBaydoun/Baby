import { addDays, diffDays } from './date';
import { clamp, normalize, normalizedEntropy, smooth } from './stats';
import type { Cycle, DayLog, ISODate, SymptomModel } from './types';
import { usableCycles } from './cycles';

/** Longest cycle position we model. Anything past this falls back to base rate. */
export const MAX_PROFILE_DAYS = 45;

/** Strength of the shrinkage prior, in pseudo-observations per day slot. */
const PRIOR_STRENGTH = 2.2;

/**
 * Learn, for every symptom the user has ever logged, *when* in the cycle it
 * shows up.
 *
 * Two alignments are built for each symptom:
 *
 *  - **forward** — indexed by cycle day. Good for things tied to the period
 *    itself (cramps on day 1-2) or to ovulation in a regular cycle.
 *  - **backward** — indexed by days remaining until the next period. Good for
 *    premenstrual symptoms, which track the *end* of the cycle and so appear
 *    to wander when you only look at cycle day.
 *
 * Whichever alignment concentrates the symptom more tightly wins, and that
 * choice is what later lets the predictor run the inference in reverse: if
 * your breasts have been sore for two days and that usually happens four days
 * before bleeding, the period is probably two days out — regardless of what
 * the calendar average says.
 *
 * Absence is only counted on days that were actually logged. A day with no
 * entry is missing data, not a symptom-free day.
 */
export function buildSymptomModels(
  logs: readonly DayLog[],
  cycles: readonly Cycle[],
): SymptomModel[] {
  const byDate = new Map<ISODate, DayLog>();
  for (const l of logs) byDate.set(l.date, l);

  const complete = usableCycles(cycles);
  if (!complete.length) return [];

  // Collect every (symptom, alignment) observation in one pass.
  const ids = new Set<string>();
  for (const l of logs) for (const k of Object.keys(l.symptoms ?? {})) ids.add(k);
  if (!ids.size) return [];

  type Acc = {
    fwdHit: number[];
    fwdExp: number[];
    fwdIntensity: number[];
    backHit: number[];
    backExp: number[];
    total: number;
    observedDays: number;
    cyclesSeen: number;
    intensitySum: number;
  };

  const acc = new Map<string, Acc>();
  const blank = (): Acc => ({
    fwdHit: new Array(MAX_PROFILE_DAYS).fill(0),
    fwdExp: new Array(MAX_PROFILE_DAYS).fill(0),
    fwdIntensity: new Array(MAX_PROFILE_DAYS).fill(0),
    backHit: new Array(MAX_PROFILE_DAYS).fill(0),
    backExp: new Array(MAX_PROFILE_DAYS).fill(0),
    total: 0,
    observedDays: 0,
    cyclesSeen: 0,
    intensitySum: 0,
  });
  for (const id of ids) acc.set(id, blank());

  for (const cycle of complete) {
    const len = cycle.length!;
    const seenThisCycle = new Set<string>();
    for (let d = 0; d < len; d++) {
      const date = addDays(cycle.start, d);
      const log = byDate.get(date);
      if (!log) continue; // missing data — contributes nothing either way
      const k = len - d; // days until the next period starts (>= 1)
      const symptoms = log.symptoms ?? {};
      for (const id of ids) {
        const a = acc.get(id)!;
        a.observedDays++;
        if (d < MAX_PROFILE_DAYS) a.fwdExp[d]++;
        if (k < MAX_PROFILE_DAYS) a.backExp[k]++;
        const intensity = symptoms[id];
        if (intensity) {
          a.total++;
          a.intensitySum += intensity;
          seenThisCycle.add(id);
          if (d < MAX_PROFILE_DAYS) {
            a.fwdHit[d]++;
            a.fwdIntensity[d] += intensity;
          }
          if (k < MAX_PROFILE_DAYS) a.backHit[k]++;
        }
      }
    }
    for (const id of seenThisCycle) acc.get(id)!.cyclesSeen++;
  }

  const models: SymptomModel[] = [];
  for (const [id, a] of acc) {
    if (a.total === 0) continue;
    const baseRate = a.observedDays ? a.total / a.observedDays : 0;

    // Beta-binomial shrinkage toward the symptom's own base rate: a day slot
    // seen once contributes, but can't on its own claim certainty.
    const posterior = (hit: number[], exp: number[]) =>
      hit.map((h, i) => (h + PRIOR_STRENGTH * baseRate) / (exp[i] + PRIOR_STRENGTH));

    // Light smoothing: bodies don't switch symptoms on precisely at midnight,
    // and it keeps sparse histograms from looking like barcodes.
    const fwd = smooth(posterior(a.fwdHit, a.fwdExp), 0.85);
    const back = smooth(posterior(a.backHit, a.backExp), 0.85);

    // Compare concentration over the region each alignment actually covers.
    const fwdSupport = fwd.slice(0, 35);
    const backSupport = back.slice(1, 22);
    const fwdEntropy = normalizedEntropy(normalize(fwdSupport));
    const backEntropy = normalizedEntropy(normalize(backSupport));

    // Backward alignment has to be meaningfully tighter to win: forward is the
    // more natural frame, and short backward support flatters its entropy.
    const anchor: SymptomModel['anchor'] = backEntropy < fwdEntropy - 0.03 ? 'premenstrual' : 'onset';
    const lockStrength = clamp(1 - Math.min(fwdEntropy, backEntropy), 0, 1);

    const intensityByCycleDay = a.fwdIntensity.map((s, i) => (a.fwdHit[i] ? s / a.fwdHit[i] : 0));

    let typicalDay = 1;
    if (anchor === 'premenstrual') {
      let best = -1;
      for (let i = 1; i < backSupport.length + 1; i++) {
        if (back[i] > best) {
          best = back[i];
          typicalDay = i;
        }
      }
    } else {
      let best = -1;
      for (let i = 0; i < fwdSupport.length; i++) {
        if (fwd[i] > best) {
          best = fwd[i];
          typicalDay = i + 1;
        }
      }
    }

    models.push({
      symptomId: id,
      observations: a.total,
      cyclesSeen: a.cyclesSeen,
      baseRate,
      anchor,
      lockStrength,
      byCycleDay: fwd,
      byDaysBefore: back,
      meanIntensity: a.total ? a.intensitySum / a.total : 0,
      intensityByCycleDay,
      typicalDay,
    });
  }

  models.sort((a, b) => b.observations - a.observations);
  return models;
}

/**
 * Log-likelihood of the symptoms observed so far in the current cycle, for
 * each candidate total cycle length.
 *
 * This is the piece that turns "what I felt" into "when it's coming". For a
 * candidate length `L`, every logged day `d` of the current cycle implies the
 * period is `L - d` days away; the learned backward profile says how likely
 * each symptom is at that distance, and multiplying those Bernoulli terms
 * across days and symptoms scores the candidate.
 *
 * Two guards keep it honest:
 *
 *  - only premenstrual-anchored, well-observed symptoms contribute (a symptom
 *    that only depends on cycle day carries no information about `L`);
 *  - the whole log-likelihood is tempered by `temper < 1`, because symptoms
 *    are heavily correlated with each other and naive-Bayes multiplication
 *    would otherwise produce absurdly sharp posteriors.
 */
export function symptomLogLikelihood(
  models: readonly SymptomModel[],
  logs: readonly DayLog[],
  cycleStart: ISODate,
  today: ISODate,
  candidateLengths: readonly number[],
  opts: { temper?: number; minCycles?: number; minLock?: number } = {},
): number[] {
  const temper = opts.temper ?? 0.34;
  const minCycles = opts.minCycles ?? 2;
  const minLock = opts.minLock ?? 0.12;

  const informative = models.filter(
    (m) => m.anchor === 'premenstrual' && m.cyclesSeen >= minCycles && m.lockStrength >= minLock,
  );
  const out = candidateLengths.map(() => 0);
  if (!informative.length) return out;

  const elapsed = diffDays(cycleStart, today);
  if (elapsed < 0) return out;

  // Only the recent part of the cycle carries premenstrual signal, and older
  // days would otherwise dominate by sheer count.
  const windowStart = Math.max(0, elapsed - 13);
  const byDate = new Map<ISODate, DayLog>();
  for (const l of logs) byDate.set(l.date, l);

  for (let ci = 0; ci < candidateLengths.length; ci++) {
    const L = candidateLengths[ci];
    if (L <= elapsed) {
      // Candidate already ruled out by the absence of bleeding; the prior
      // handles that, so stay neutral here.
      continue;
    }
    let ll = 0;
    for (let d = windowStart; d <= elapsed; d++) {
      const log = byDate.get(addDays(cycleStart, d));
      if (!log || !log.symptoms) continue;
      const k = L - d;
      for (const m of informative) {
        const p = clamp(k < m.byDaysBefore.length ? m.byDaysBefore[k] : m.baseRate, 0.005, 0.995);
        const present = !!log.symptoms[m.symptomId];
        // Weight each symptom by how reliably it locks to the anchor.
        ll += m.lockStrength * Math.log(present ? p : 1 - p);
      }
    }
    out[ci] = ll * temper;
  }

  // Shift so the maximum is 0 — keeps exp() well-conditioned downstream.
  const max = Math.max(...out);
  return out.map((x) => (Number.isFinite(max) ? x - max : 0));
}

/**
 * Forecast a symptom forward over `horizon` days, marginalising over when the
 * next period is likely to start.
 *
 * `periodStartPmf[i]` is P(next period starts `i + pmfOffset` days from
 * today), which is exactly the uncertainty a naive "you'll get cramps on the
 * 14th" forecast throws away.
 */
export function forecastSymptom(
  model: SymptomModel,
  currentCycleDay: number,
  periodStartPmf: readonly number[],
  pmfOffset: number,
  horizon: number,
): { probability: number; expectedIntensity: number }[] {
  const out: { probability: number; expectedIntensity: number }[] = [];

  for (let t = 0; t < horizon; t++) {
    let p = 0;
    for (let i = 0; i < periodStartPmf.length; i++) {
      const weight = periodStartPmf[i];
      if (weight <= 0) continue;
      const startsIn = i + pmfOffset; // days from today until next period
      let q: number;
      if (t < startsIn) {
        // Still in the current cycle under this hypothesis.
        const daysBefore = startsIn - t;
        const cycleDay = currentCycleDay + t;
        q =
          model.anchor === 'premenstrual'
            ? daysBefore < model.byDaysBefore.length
              ? model.byDaysBefore[daysBefore]
              : model.baseRate
            : cycleDay - 1 < model.byCycleDay.length
              ? model.byCycleDay[cycleDay - 1]
              : model.baseRate;
      } else {
        // Into the next cycle: index from its start.
        const d = t - startsIn;
        q = d < model.byCycleDay.length ? model.byCycleDay[d] : model.baseRate;
      }
      p += weight * q;
    }

    const day = currentCycleDay + t - 1;
    const intensity =
      day >= 0 && day < model.intensityByCycleDay.length && model.intensityByCycleDay[day] > 0
        ? model.intensityByCycleDay[day]
        : model.meanIntensity;

    out.push({ probability: clamp(p, 0, 1), expectedIntensity: intensity });
  }
  return out;
}
