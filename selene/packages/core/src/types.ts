/**
 * Core domain types for Selene.
 *
 * Everything in `@selene/core` is pure: no I/O, no globals, no Date.now().
 * Callers pass in "today" explicitly so predictions are deterministic and
 * trivially testable.
 */

/** Calendar date, `YYYY-MM-DD`, always interpreted in the user's local zone. */
export type ISODate = string;

/** Bleeding intensity. 0 means "logged, but no bleeding". */
export enum Flow {
  None = 0,
  Spotting = 1,
  Light = 2,
  Medium = 3,
  Heavy = 4,
}

/** How strongly a symptom showed up on a given day. */
export type Intensity = 1 | 2 | 3;

export type SymptomCategory =
  | 'pain'
  | 'mood'
  | 'energy'
  | 'digestive'
  | 'skin'
  | 'fluid'
  | 'other';

export interface SymptomDef {
  id: string;
  label: string;
  category: SymptomCategory;
  icon: string;
  /**
   * Whether this symptom is generally experienced as unpleasant (-1),
   * pleasant (+1) or neutral (0). Used only for summarising a day, never
   * for judging what the user logs.
   */
  valence: -1 | 0 | 1;
}

/** Cervical mucus, ordered from least to most fertile. */
export type Mucus = 'dry' | 'sticky' | 'creamy' | 'watery' | 'eggwhite';

export type LhResult = 'negative' | 'positive';

export interface DayLog {
  date: ISODate;
  flow?: Flow;
  /** symptom id -> intensity */
  symptoms?: Record<string, Intensity>;
  /** -2 (awful) .. +2 (great) */
  mood?: -2 | -1 | 0 | 1 | 2;
  /** 1 (drained) .. 5 (energised) */
  energy?: 1 | 2 | 3 | 4 | 5;
  /** Basal body temperature in °C, taken at waking. */
  bbt?: number;
  mucus?: Mucus;
  lh?: LhResult;
  sex?: { occurred: boolean; protected?: boolean };
  sleepHours?: number;
  weightKg?: number;
  notes?: string;
}

/** One observed menstrual cycle: `start` inclusive, `end` exclusive. */
export interface Cycle {
  /** First day of bleeding (cycle day 1). */
  start: ISODate;
  /** First day of the *next* cycle, or undefined for the in-progress cycle. */
  nextStart?: ISODate;
  /** Length in days. Undefined while the cycle is still running. */
  length?: number;
  /** Number of consecutive bleeding days at the start of this cycle. */
  bleedDays: number;
  /**
   * Ovulation day (cycle day, 1-indexed) if it could be confirmed from BBT,
   * LH or mucus data. Undefined when it was never observed.
   */
  ovulationDay?: number;
  /** How ovulation was determined, when it was. */
  ovulationSource?: OvulationSource;
  /** Cycle length is implausible (<15 or >90 days) — likely a logging gap. */
  suspect: boolean;
}

export type OvulationSource = 'bbt' | 'lh' | 'mucus' | 'fusion' | 'model';

export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'ovulation' | 'luteal';

/** A probability mass function over day offsets from a reference date. */
export interface Pmf {
  /** Offset in days from the reference date for `p[0]`. */
  offset: number;
  /** Probabilities, summing to ~1. */
  p: number[];
}

export interface Interval {
  /** Most likely value. */
  point: number;
  /** Lower bound of the credible interval. */
  low: number;
  /** Upper bound of the credible interval. */
  high: number;
  /** Coverage of [low, high], e.g. 0.8. */
  coverage: number;
}

export interface CycleStats {
  /** Number of completed, non-suspect cycles used. */
  n: number;
  /** Recency-weighted robust mean cycle length. */
  meanLength: number;
  /** Robust standard deviation (scaled MAD, blended with the prior). */
  sdLength: number;
  medianLength: number;
  shortest?: number;
  longest?: number;
  /** Mean number of bleeding days per cycle. */
  meanBleedDays: number;
  /** Estimated luteal phase length (ovulation -> next period). */
  lutealLength: number;
  /** Days of change in cycle length per cycle (weighted regression slope). */
  trendPerCycle: number;
  /** Coefficient of variation of recent cycle lengths. */
  cv: number;
  /** 0..100, higher = more predictable. */
  regularity: number;
}

export interface PredictedEvent {
  /** Most likely date. */
  date: ISODate;
  /** 80% credible interval. */
  earliest: ISODate;
  latest: ISODate;
  /** Full predictive distribution over dates. */
  pmf: Pmf;
  /** Reference date that `pmf.offset` is measured from. */
  reference: ISODate;
  /** 0..1 — how much to trust this. */
  confidence: number;
}

export interface FertilityDay {
  date: ISODate;
  /** P(this is the day of ovulation). */
  pOvulation: number;
  /**
   * Probability that unprotected intercourse on this day results in
   * conception, marginalised over ovulation-day uncertainty.
   */
  pConception: number;
}

export interface SymptomForecastDay {
  date: ISODate;
  /** P(symptom present at all). */
  probability: number;
  /** Expected intensity given presence, 1..3. */
  expectedIntensity: number;
}

export interface SymptomModel {
  symptomId: string;
  /** Days on which this symptom was logged, total. */
  observations: number;
  /** Cycles in which it appeared at least once. */
  cyclesSeen: number;
  /** Overall probability of the symptom on any observed day. */
  baseRate: number;
  /**
   * Which anchor the symptom locks onto: 'onset' means "N days after the
   * period starts", 'premenstrual' means "N days before the next period".
   * Chosen by whichever alignment is more sharply concentrated.
   */
  anchor: 'onset' | 'premenstrual';
  /** How tightly the symptom clusters around its anchor, 0..1. */
  lockStrength: number;
  /** P(symptom | cycle day), index `i` = cycle day `i + 1`. */
  byCycleDay: number[];
  /** P(symptom | `i` days before the next period starts). Index 0 unused. */
  byDaysBefore: number[];
  /** Mean logged intensity on days the symptom was present, 1..3. */
  meanIntensity: number;
  /** Mean intensity by cycle day, 0 where never seen. */
  intensityByCycleDay: number[];
  /** Cycle day for `onset`, days-before-period for `premenstrual`. */
  typicalDay: number;
}

export type InsightLevel = 'info' | 'notice' | 'attention';

export interface Insight {
  id: string;
  level: InsightLevel;
  title: string;
  body: string;
  /** Set when the insight is worth raising with a clinician. */
  clinical?: boolean;
}

export interface Prediction {
  today: ISODate;
  stats: CycleStats;
  /** Cycle day today, 1-indexed. Undefined if no cycle has ever started. */
  cycleDay?: number;
  phase: Phase;
  /** 0..1 progress through the current cycle. */
  phaseProgress: number;
  nextPeriod: PredictedEvent;
  /** Predicted end of the next period. */
  nextPeriodEnd: ISODate;
  ovulation: PredictedEvent;
  fertileWindow: { start: ISODate; end: ISODate; peak: ISODate };
  /** True when this cycle's ovulation is already behind us. */
  ovulationPassed: boolean;
  /**
   * Rough fertile window for the cycle *after* this one. Only set once the
   * current window has passed, and deliberately wider: it inherits the
   * uncertainty of the next period date on top of the luteal estimate.
   */
  nextCycleFertileWindow?: { start: ISODate; end: ISODate; peak: ISODate };
  fertility: FertilityDay[];
  /** Days late, if the period is overdue. 0 otherwise. */
  daysLate: number;
  symptomModels: SymptomModel[];
  symptomForecast: Record<string, SymptomForecastDay[]>;
  insights: Insight[];
  /**
   * Modelled hormone levels for today, each 0..1. These are *illustrative*
   * curve fits for visualisation, not measurements.
   */
  hormones: HormoneLevels;
}

export interface HormoneLevels {
  estrogen: number;
  progesterone: number;
  lh: number;
  fsh: number;
  testosterone: number;
}
