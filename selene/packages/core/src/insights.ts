import { formatShort, relativeDays } from './date';
import { SYMPTOM_BY_ID } from './symptoms';
import { usableCycles } from './cycles';
import type {
  Cycle,
  CycleStats,
  Insight,
  ISODate,
  Phase,
  PredictedEvent,
  SymptomModel,
} from './types';

export interface InsightInput {
  today: ISODate;
  stats: CycleStats;
  cycles: readonly Cycle[];
  symptomModels: readonly SymptomModel[];
  daysLate: number;
  nextPeriod: PredictedEvent;
  cycleDay?: number;
  phase: Phase;
}

/**
 * Turn the model into plain-language observations.
 *
 * Framing rules, applied consistently: describe what the data shows, never
 * diagnose. Where a pattern is one that clinicians ask about, say so and
 * suggest raising it — flagged with `clinical` so the UI can present it
 * calmly rather than as an alarm.
 */
export function buildInsights(input: InsightInput): Insight[] {
  const { stats, cycles, symptomModels, daysLate, nextPeriod, today } = input;
  const out: Insight[] = [];
  const complete = usableCycles(cycles);
  const n = complete.length;

  // ---- data coverage -----------------------------------------------------
  if (n === 0) {
    out.push({
      id: 'no-data',
      level: 'info',
      title: 'Starting from the textbook',
      body: 'With no complete cycles logged yet, predictions use a population average of 28.5 days. Log one period start and end, and the model switches to your own pattern.',
    });
  } else if (n < 3) {
    out.push({
      id: 'thin-data',
      level: 'info',
      title: `Learning your pattern — ${n} cycle${n === 1 ? '' : 's'} in`,
      body: 'Estimates are still pulled toward the population average. Around the third or fourth logged cycle they become mostly yours, and the predicted range narrows noticeably.',
    });
  }

  // ---- lateness ----------------------------------------------------------
  if (daysLate > 0) {
    const severe = daysLate >= 7;
    out.push({
      id: 'late',
      level: severe ? 'attention' : 'notice',
      title: `${daysLate} day${daysLate === 1 ? '' : 's'} past the usual point`,
      body: severe
        ? 'A cycle running a week or more long happens for plenty of ordinary reasons — travel, illness, stress, sleep disruption, changes in training or weight. If pregnancy is possible, a test is the fastest way to rule it in or out, and a repeatedly missed period is worth mentioning to a clinician.'
        : 'Still well within normal variation. The prediction has already shifted to account for it.',
      clinical: severe,
    });
  }

  // ---- variability -------------------------------------------------------
  if (n >= 3) {
    const spread = (stats.longest ?? 0) - (stats.shortest ?? 0);
    if (stats.sdLength >= 7 || spread >= 12) {
      out.push({
        id: 'irregular',
        level: 'notice',
        title: 'Cycle length varies a lot',
        body: `Your cycles have ranged from ${stats.shortest} to ${stats.longest} days. Wide variation makes any date prediction a range rather than a point — which is why the forecast shows a band. Persistent irregularity is something a clinician can help look into.`,
        clinical: spread >= 16,
      });
    } else if (stats.regularity >= 78) {
      out.push({
        id: 'regular',
        level: 'info',
        title: `Unusually steady — ${stats.regularity}/100`,
        body: `Your cycle length holds within about ±${stats.sdLength.toFixed(1)} days. That regularity is what lets the model predict this tightly.`,
      });
    }
  }

  // ---- length extremes ---------------------------------------------------
  if (n >= 3 && stats.meanLength < 21) {
    out.push({
      id: 'short-cycles',
      level: 'attention',
      title: 'Cycles are running short',
      body: `Your average is about ${stats.meanLength.toFixed(1)} days. Cycles consistently under 21 days are worth raising with a clinician — it's a common thing to check and usually straightforward to look into.`,
      clinical: true,
    });
  }
  if (n >= 3 && stats.meanLength > 35) {
    out.push({
      id: 'long-cycles',
      level: 'attention',
      title: 'Cycles are running long',
      body: `Your average is about ${stats.meanLength.toFixed(1)} days. Consistently over 35 days is another pattern clinicians like to know about.`,
      clinical: true,
    });
  }

  // ---- luteal phase ------------------------------------------------------
  const withOv = complete.filter((c) => c.ovulationDay !== undefined);
  if (withOv.length >= 2 && stats.lutealLength < 10.5) {
    out.push({
      id: 'short-luteal',
      level: 'notice',
      title: 'Short luteal phase',
      body: `From your confirmed ovulation days, the gap to the next period averages about ${stats.lutealLength.toFixed(1)} days. Under roughly 10 days is worth a mention if you're trying to conceive.`,
      clinical: true,
    });
  }

  // ---- bleeding length ---------------------------------------------------
  if (stats.meanBleedDays >= 7.5) {
    out.push({
      id: 'long-bleed',
      level: 'notice',
      title: 'Periods lasting a week or more',
      body: `Bleeding averages ${stats.meanBleedDays.toFixed(1)} days. Consistently over 7 days is another one to raise, particularly alongside heavy flow or fatigue.`,
      clinical: true,
    });
  }

  // ---- drift -------------------------------------------------------------
  if (n >= 5 && Math.abs(stats.trendPerCycle) >= 0.55) {
    const dir = stats.trendPerCycle > 0 ? 'lengthening' : 'shortening';
    out.push({
      id: 'trend',
      level: 'info',
      title: `Cycles are slowly ${dir}`,
      body: `About ${Math.abs(stats.trendPerCycle).toFixed(1)} days per cycle across your recent history. The forecast follows this drift instead of averaging it away.`,
    });
  }

  // ---- what the symptoms know -------------------------------------------
  const premenstrual = symptomModels
    .filter((m) => m.anchor === 'premenstrual' && m.cyclesSeen >= 2 && m.lockStrength >= 0.15)
    .slice(0, 3);
  for (const m of premenstrual) {
    const label = SYMPTOM_BY_ID[m.symptomId]?.label ?? m.symptomId;
    out.push({
      id: `symptom-${m.symptomId}`,
      level: 'info',
      title: `${label} arrives about ${m.typicalDay} day${m.typicalDay === 1 ? '' : 's'} before bleeding`,
      body: `Seen in ${m.cyclesSeen} cycle${m.cyclesSeen === 1 ? '' : 's'}. Because it tracks the *end* of your cycle rather than a fixed calendar day, logging it actually moves the prediction.`,
    });
  }

  const onsetLocked = symptomModels
    .filter((m) => m.anchor === 'onset' && m.cyclesSeen >= 2 && m.lockStrength >= 0.2)
    .slice(0, 2);
  for (const m of onsetLocked) {
    const label = SYMPTOM_BY_ID[m.symptomId]?.label ?? m.symptomId;
    out.push({
      id: `symptom-onset-${m.symptomId}`,
      level: 'info',
      title: `${label} peaks around cycle day ${m.typicalDay}`,
      body: `Logged in ${m.cyclesSeen} cycle${m.cyclesSeen === 1 ? '' : 's'}, most often at intensity ${m.meanIntensity.toFixed(1)} of 3.`,
    });
  }

  // ---- the headline ------------------------------------------------------
  out.unshift({
    id: 'next-period',
    level: 'info',
    title: `Next period ${relativeDays(today, nextPeriod.date)}`,
    body: `Most likely ${formatShort(nextPeriod.date)}, with an 80% window of ${formatShort(nextPeriod.earliest)} to ${formatShort(nextPeriod.latest)}. Confidence ${Math.round(nextPeriod.confidence * 100)}%.`,
  });

  return out;
}
