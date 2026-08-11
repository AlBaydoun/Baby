import { addDays, diffDays } from './date';
import { Flow } from './types';
import {
  buildCycles,
  computeStats,
  detectOvulation,
  indexLogs,
  usableCycles,
  MAX_PLAUSIBLE_CYCLE,
  MIN_PLAUSIBLE_CYCLE,
  PRIOR_MEAN,
  PRIOR_SD,
} from './cycles';
import {
  clamp,
  highestDensityInterval,
  kalmanLocalTrend,
  normalize,
  normalPdf,
  pmfMode,
  quantile,
  recencyWeights,
  studentTPdf,
  sum,
} from './stats';
import {
  conceptionCurve,
  hormoneLevels,
  ovulationPmfFromPeriod,
  phaseFor,
} from './fertility';
import { buildSymptomModels, forecastSymptom, symptomLogLikelihood } from './symptom-model';
import { buildInsights } from './insights';
import type {
  Cycle,
  DayLog,
  FertilityDay,
  ISODate,
  Prediction,
  PredictedEvent,
  SymptomForecastDay,
} from './types';

/** Cycle lengths we're willing to entertain at all. */
const L_MIN = 10;
const L_MAX = 100;

/** Fraction of probability mass reserved for "bodies do surprising things". */
const SURPRISE_FLOOR = 0.015;

const FORECAST_HORIZON = 60;
const FERTILITY_HORIZON = 40;

export interface PredictOptions {
  today?: ISODate;
  /** Days of symptom forecast to produce. */
  horizon?: number;
  /** Set false to ignore logged symptoms when predicting the next period. */
  useSymptoms?: boolean;
}

/**
 * The prediction engine.
 *
 * The next period date comes out of a posterior over the *length of the cycle
 * currently in progress*, assembled in four stages:
 *
 *  1. **Prior** — an ensemble of three views of the history: a Bayesian
 *     Student-t predictive (heavy-tailed, shrunk to a population prior when
 *     data is thin), a recency-weighted kernel density over observed lengths
 *     (captures a bimodal or skewed personal pattern), and a Kalman local-trend
 *     forecast (tracks genuine drift). A small uniform floor keeps the tails
 *     honest.
 *  2. **Censoring** — today has come and gone without bleeding, so every
 *     candidate length shorter than the elapsed days is impossible. Renormalising
 *     on that fact is why a late period pushes the estimate forward on its own,
 *     with no special-case "you're late" branch.
 *  3. **Symptom likelihood** — learned premenstrual symptom timing scores each
 *     candidate against what's actually been logged this cycle.
 *  4. **Ovulation evidence** — if BBT, LH or mucus pinned ovulation in *this*
 *     cycle, the luteal phase is the stable part, so that observation
 *     constrains the answer more tightly than any amount of history.
 *
 * Everything downstream — fertile window, conception odds, symptom forecast —
 * is derived by marginalising over that one posterior, so the uncertainty
 * stays consistent across the whole app instead of each panel inventing its
 * own confidence.
 */
export function predict(logs: readonly DayLog[], options: PredictOptions = {}): Prediction {
  const today = options.today ?? new Date().toISOString().slice(0, 10);
  const horizon = options.horizon ?? FORECAST_HORIZON;
  const useSymptoms = options.useSymptoms ?? true;

  const cycles = buildCycles(logs, today);
  const stats = computeStats(cycles);
  const symptomModels = buildSymptomModels(logs, cycles);

  const current = lastCycleOnOrBefore(cycles, today);

  // ---- no data at all: return an honest, prior-only shell -----------------
  if (!current) {
    return emptyPrediction(today, stats, symptomModels, logs, cycles);
  }

  const elapsed = diffDays(current.start, today); // 0 on the first day of bleeding
  const cycleDay = elapsed + 1;

  const candidates: number[] = [];
  for (let L = L_MIN; L <= L_MAX; L++) candidates.push(L);

  const prior = buildLengthPrior(cycles, stats, candidates);

  // ---- stage 2: censoring on "no period logged yet" -----------------------
  // Today with no bleeding is weaker evidence than today explicitly logged as
  // flow-free: in the second case the cycle definitively runs past today.
  const index = indexLogs(logs);
  const todayLog = index.get(today);
  const todayIsDry =
    !!todayLog && todayLog.flow !== undefined && todayLog.flow < Flow.Spotting;
  const minLength = elapsed + (todayIsDry ? 1 : 0);
  const censored = candidates.map((L, i) => (L < minLength ? 0 : prior[i]));

  // ---- stage 3: symptom evidence -----------------------------------------
  let logPost = censored.map((p) => (p > 0 ? Math.log(p) : -Infinity));
  if (useSymptoms) {
    const ll = symptomLogLikelihood(symptomModels, logs, current.start, today, candidates);
    logPost = logPost.map((lp, i) => lp + ll[i]);
  }

  // ---- stage 4: ovulation observed in the cycle in progress ---------------
  const currentOv = detectOvulation(index, current.start, elapsed + 1, true);
  if (currentOv) {
    const implied = currentOv.day + stats.lutealLength;
    const sd = Math.sqrt(currentOv.sd * currentOv.sd + 1.5 * 1.5);
    logPost = logPost.map((lp, i) => lp + Math.log(normalPdf(candidates[i], implied, sd) + 1e-9));
  }

  const maxLp = Math.max(...logPost.filter((x) => Number.isFinite(x)));
  let posterior = normalize(
    logPost.map((lp) => (Number.isFinite(lp) ? Math.exp(lp - maxLp) : 0)),
  );

  // Blend in a floor so the app never claims more certainty than a body owes it.
  const live = posterior.filter((p) => p > 0).length || 1;
  posterior = normalize(
    posterior.map((p, i) => (censored[i] > 0 ? p * (1 - SURPRISE_FLOOR) + SURPRISE_FLOOR / live : 0)),
  );

  // ---- turn the length posterior into a date distribution ----------------
  // offset from today until the next period = L - elapsed.
  const offsets = candidates.map((L) => L - elapsed);
  const firstIdx = offsets.findIndex((o) => o >= 0);
  const pmfOffset = firstIdx >= 0 ? offsets[firstIdx] : 0;
  const datePmf = normalize(posterior.slice(Math.max(firstIdx, 0)));

  const modeOffset = pmfMode(datePmf, pmfOffset);
  const [loOffset, hiOffset] = highestDensityInterval(datePmf, 0.8, pmfOffset);

  // How late are we, judged against the *uncensored* expectation?
  const rawMode = pmfMode(prior, L_MIN);
  const daysLate = Math.max(0, elapsed - rawMode);

  const confidence = confidenceFrom(stats, hiOffset - loOffset, symptomModels.length > 0);

  const nextPeriod: PredictedEvent = {
    date: addDays(today, modeOffset),
    earliest: addDays(today, loOffset),
    latest: addDays(today, hiOffset),
    pmf: { offset: pmfOffset, p: datePmf },
    reference: today,
    confidence,
  };
  const bleedLen = Math.max(2, Math.round(stats.meanBleedDays));
  const nextPeriodEnd = addDays(nextPeriod.date, bleedLen - 1);

  // ---- ovulation ---------------------------------------------------------
  const ovu = buildOvulationEvent(
    today,
    datePmf,
    pmfOffset,
    stats.lutealLength,
    currentOv ? { day: currentOv.day, sd: currentOv.sd, start: current.start } : undefined,
    confidence,
  );

  // ---- fertility ---------------------------------------------------------
  const fertility = buildFertility(today, ovu, FERTILITY_HORIZON);
  const window = fertileWindowFrom(fertility, ovu.date);

  // Once ovulation is behind us, the current fertile window is history. Saying
  // "most likely Aug 3 to Aug 9" on August 11 is worse than saying nothing, so
  // project the following cycle's window instead and let the UI say which is
  // which.
  const ovulationPassed = ovu.date < today;
  const nextOvDay = clamp(stats.meanLength - stats.lutealLength, 6, stats.meanLength - 5);
  const nextOvDate = addDays(nextPeriod.date, Math.round(nextOvDay) - 1);
  const nextCycleFertileWindow = ovulationPassed
    ? { start: addDays(nextOvDate, -5), end: addDays(nextOvDate, 1), peak: addDays(nextOvDate, -1) }
    : undefined;

  // ---- phase -------------------------------------------------------------
  const predictedLength = Math.max(elapsed + modeOffset, MIN_PLAUSIBLE_CYCLE);
  const predictedOvDay = clamp(
    currentOv?.day ?? diffDays(current.start, ovu.date) + 1,
    5,
    Math.max(6, predictedLength - 5),
  );
  const phase = phaseFor(cycleDay, stats.meanBleedDays, predictedOvDay, predictedLength);
  const phaseProgress = clamp(elapsed / Math.max(predictedLength, 1), 0, 1);
  const hormones = hormoneLevels(cycleDay, predictedOvDay, predictedLength, stats.meanBleedDays);

  // ---- symptom forecast --------------------------------------------------
  const symptomForecast: Record<string, SymptomForecastDay[]> = {};
  for (const model of symptomModels) {
    if (model.observations < 2) continue;
    const raw = forecastSymptom(model, cycleDay, datePmf, pmfOffset, horizon);
    symptomForecast[model.symptomId] = raw.map((r, i) => ({
      date: addDays(today, i),
      probability: r.probability,
      expectedIntensity: r.expectedIntensity,
    }));
  }

  const insights = buildInsights({
    today,
    stats,
    cycles,
    symptomModels,
    daysLate,
    nextPeriod,
    cycleDay,
    phase,
  });

  return {
    today,
    stats,
    cycleDay,
    phase,
    phaseProgress,
    nextPeriod,
    nextPeriodEnd,
    ovulation: ovu,
    fertileWindow: window,
    ovulationPassed,
    nextCycleFertileWindow,
    fertility,
    daysLate,
    symptomModels,
    symptomForecast,
    insights,
    hormones,
  };
}

// ---------------------------------------------------------------------------
// Prior construction
// ---------------------------------------------------------------------------

/**
 * Ensemble prior over the length of the cycle in progress.
 *
 * No single estimator is right across the whole data range: the t-predictive
 * behaves well with two cycles and badly with twenty (it can't see structure),
 * the KDE is the reverse, and the Kalman filter is the only one that notices
 * a body whose cycles are steadily getting longer. Mixing them, with weights
 * that shift toward the empirical view as evidence accumulates, is more
 * robust than picking a favourite.
 */
export function buildLengthPrior(
  cycles: readonly Cycle[],
  stats: ReturnType<typeof computeStats>,
  candidates: readonly number[],
): number[] {
  const usable = usableCycles(cycles);
  const lengths = usable.map((c) => c.length!);
  const n = lengths.length;

  // -- component A: Bayesian Student-t predictive.
  const nEff = n + 2.5; // prior worth ~2.5 observations
  const nu = Math.max(3, n + 2);
  const tScale = Math.max(stats.sdLength * Math.sqrt(1 + 1 / nEff), 0.9);
  const tMu = stats.meanLength + (n >= 4 ? stats.trendPerCycle * 0.5 : 0);

  // -- component B: recency-weighted Gaussian KDE over observed lengths.
  const w = recencyWeights(n, 0.87);
  const wSum = sum(w) || 1;
  const iqr = n >= 4 ? quantile(lengths, 0.75) - quantile(lengths, 0.25) : stats.sdLength * 1.34;
  const bw = Math.max(1.15, 0.95 * Math.min(stats.sdLength, iqr / 1.34 || stats.sdLength) * Math.pow(Math.max(n, 1), -0.2));

  // -- component C: Kalman local-trend one-step forecast.
  const kal = kalmanLocalTrend(lengths, { measurementNoise: Math.max(stats.sdLength ** 2, 1) });
  const kalSd = Math.max(Math.sqrt(kal.predictiveVar), 1);

  // Weights: the empirical view only earns its keep once there's history.
  const wEmpirical = 0.42 * (n / (n + 3.5));
  const wKalman = n >= 3 ? 0.24 : 0.1;
  const wT = 1 - wEmpirical - wKalman;

  const out = candidates.map((L) => {
    const a = studentTPdf(L, nu, tMu, tScale);
    let b = 0;
    if (n > 0) {
      for (let i = 0; i < n; i++) b += (w[i] / wSum) * normalPdf(L, lengths[i], bw);
    }
    const c = normalPdf(L, kal.next, kalSd);
    let p = wT * a + wEmpirical * b + wKalman * c;
    // Hard zero outside the plausible range — a 9-day or 101-day "cycle" is a
    // logging artefact, not a prediction we should ever surface.
    if (L < MIN_PLAUSIBLE_CYCLE || L > MAX_PLAUSIBLE_CYCLE) p *= 0.02;
    return p;
  });

  return normalize(out);
}

// ---------------------------------------------------------------------------
// Derived events
// ---------------------------------------------------------------------------

function buildOvulationEvent(
  today: ISODate,
  periodPmf: readonly number[],
  pmfOffset: number,
  luteal: number,
  observed: { day: number; sd: number; start: ISODate } | undefined,
  baseConfidence: number,
): PredictedEvent {
  if (observed) {
    // Ovulation already happened and we saw it — report it with a tight band
    // rather than re-deriving it from the period forecast.
    const date = addDays(observed.start, observed.day - 1);
    const span = Math.max(1, Math.round(observed.sd * 1.5));
    const width = span * 2 + 1;
    const p: number[] = [];
    for (let i = 0; i < width; i++) p.push(normalPdf(i - span, 0, Math.max(observed.sd, 0.6)));
    const offset = diffDays(today, date) - span;
    return {
      date,
      earliest: addDays(date, -span),
      latest: addDays(date, span),
      pmf: { offset, p: normalize(p) },
      reference: today,
      confidence: clamp(baseConfidence + 0.2, 0, 0.97),
    };
  }

  const { pmf, shift } = ovulationPmfFromPeriod(periodPmf, luteal);
  const offset = pmfOffset + shift;
  const mode = pmfMode(pmf, offset);
  const [lo, hi] = highestDensityInterval(pmf, 0.8, offset);
  return {
    date: addDays(today, mode),
    earliest: addDays(today, lo),
    latest: addDays(today, hi),
    pmf: { offset, p: pmf },
    reference: today,
    confidence: clamp(baseConfidence * 0.85, 0, 0.9),
  };
}

function buildFertility(today: ISODate, ovu: PredictedEvent, horizon: number): FertilityDay[] {
  // Re-express the ovulation PMF on a fixed 0..horizon frame starting today.
  const grid = new Array(horizon).fill(0);
  for (let i = 0; i < ovu.pmf.p.length; i++) {
    const idx = i + ovu.pmf.offset;
    if (idx >= 0 && idx < horizon) grid[idx] += ovu.pmf.p[i];
  }
  const conception = conceptionCurve(grid, horizon);
  return grid.map((pOv, i) => ({
    date: addDays(today, i),
    pOvulation: pOv,
    pConception: conception[i],
  }));
}

function fertileWindowFrom(
  days: readonly FertilityDay[],
  ovulationDate: ISODate,
): { start: ISODate; end: ISODate; peak: ISODate } {
  const peakVal = Math.max(...days.map((d) => d.pConception), 0);
  if (peakVal <= 0) {
    return {
      start: addDays(ovulationDate, -5),
      end: addDays(ovulationDate, 1),
      peak: addDays(ovulationDate, -1),
    };
  }
  const threshold = peakVal * 0.18;
  const idx = days.map((d, i) => (d.pConception >= threshold ? i : -1)).filter((i) => i >= 0);
  const peakIdx = days.reduce((best, d, i) => (d.pConception > days[best].pConception ? i : best), 0);
  const start = days[idx.length ? idx[0] : peakIdx].date;
  const end = days[idx.length ? idx[idx.length - 1] : peakIdx].date;
  return { start, end, peak: days[peakIdx].date };
}

function confidenceFrom(
  stats: ReturnType<typeof computeStats>,
  intervalWidth: number,
  hasSymptomModel: boolean,
): number {
  const dataScore = clamp(stats.n / 6, 0, 1);
  const spreadScore = clamp(1 - (intervalWidth - 2) / 14, 0, 1);
  const regScore = stats.regularity / 100;
  const base = 0.42 * dataScore + 0.36 * spreadScore + 0.22 * regScore;
  return clamp(base + (hasSymptomModel ? 0.04 : 0), 0.05, 0.97);
}

function lastCycleOnOrBefore(cycles: readonly Cycle[], date: ISODate): Cycle | undefined {
  let found: Cycle | undefined;
  for (const c of cycles) if (c.start <= date) found = c;
  return found;
}

function emptyPrediction(
  today: ISODate,
  stats: ReturnType<typeof computeStats>,
  symptomModels: Prediction['symptomModels'],
  logs: readonly DayLog[],
  cycles: readonly Cycle[],
): Prediction {
  const mu = PRIOR_MEAN;
  const width = 21;
  const p = normalize(
    Array.from({ length: width }, (_, i) => normalPdf(i, (width - 1) / 2, PRIOR_SD)),
  );
  const offset = Math.round(mu - (width - 1) / 2);
  const nextPeriod: PredictedEvent = {
    date: addDays(today, Math.round(mu)),
    earliest: addDays(today, Math.round(mu - PRIOR_SD * 1.3)),
    latest: addDays(today, Math.round(mu + PRIOR_SD * 1.3)),
    pmf: { offset, p },
    reference: today,
    confidence: 0.05,
  };
  const ovu = buildOvulationEvent(today, p, offset, stats.lutealLength, undefined, 0.05);
  const fertility = buildFertility(today, ovu, FERTILITY_HORIZON);
  return {
    today,
    stats,
    cycleDay: undefined,
    phase: 'follicular',
    phaseProgress: 0,
    nextPeriod,
    nextPeriodEnd: addDays(nextPeriod.date, Math.round(stats.meanBleedDays) - 1),
    ovulation: ovu,
    fertileWindow: fertileWindowFrom(fertility, ovu.date),
    ovulationPassed: false,
    fertility,
    daysLate: 0,
    symptomModels,
    symptomForecast: {},
    insights: buildInsights({
      today,
      stats,
      cycles,
      symptomModels,
      daysLate: 0,
      nextPeriod,
      cycleDay: undefined,
      phase: 'follicular',
    }),
    hormones: hormoneLevels(1, 14, 28, stats.meanBleedDays),
  };
}

/**
 * Probability the period starts on or before each of the next `days` days.
 * Handy for "there's a 90% chance by Friday" style copy.
 */
export function cumulativeStartProbability(event: PredictedEvent, days: number): number[] {
  const out: number[] = [];
  let acc = 0;
  for (let t = 0; t < days; t++) {
    const idx = t - event.pmf.offset;
    if (idx >= 0 && idx < event.pmf.p.length) acc += event.pmf.p[idx];
    out.push(clamp(acc, 0, 1));
  }
  return out;
}
