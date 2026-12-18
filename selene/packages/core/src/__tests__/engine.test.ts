import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  addDays,
  buildCycles,
  buildSymptomModels,
  computeStats,
  cumulativeStartProbability,
  deserialize,
  diffDays,
  findPeriodStarts,
  Flow,
  generateDemoLogs,
  highestDensityInterval,
  isValidISO,
  formatShort,
  plural,
  relativeDays,
  kalmanLocalTrend,
  mergeLogs,
  predict,
  robustLocation,
  serialize,
  toCsv,
  upsertLog,
  weekday,
  type DayLog,
  type ISODate,
} from '../index';

const TODAY: ISODate = '2026-08-11';

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

describe('dates', () => {
  test('add and diff are inverses across month and year boundaries', () => {
    assert.equal(addDays('2026-01-31', 1), '2026-02-01');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2024-02-28', 1), '2024-02-29'); // leap year
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(diffDays('2026-01-01', '2026-12-31'), 364);
    assert.equal(diffDays('2026-08-11', '2026-08-11'), 0);
  });

  test('validation rejects impossible calendar dates', () => {
    assert.equal(isValidISO('2026-02-30'), false);
    assert.equal(isValidISO('2026-13-01'), false);
    assert.equal(isValidISO('2026-8-1'), false);
    assert.equal(isValidISO('2026-02-28'), true);
  });

  test('Russian plurals pick the right form for every ending', () => {
    const f: [string, string, string] = ['день', 'дня', 'дней'];
    const cases: [number, string][] = [
      [1, 'день'], [2, 'дня'], [4, 'дня'], [5, 'дней'], [11, 'дней'], [12, 'дней'],
      [14, 'дней'], [21, 'день'], [22, 'дня'], [25, 'дней'], [101, 'день'], [111, 'дней'],
    ];
    for (const [n, want] of cases) assert.equal(plural(n, f), want, `${n}`);
    assert.equal(relativeDays('2026-12-18', '2026-12-30'), 'через 12 дней');
    assert.equal(relativeDays('2026-12-18', '2026-12-21'), 'через 3 дня');
    assert.equal(relativeDays('2026-12-18', '2026-12-17'), 'вчера');
    assert.equal(formatShort('2026-12-28'), '28 дек');
  });

  test('weekday is anchored correctly', () => {
    // 2026-08-11 is a Tuesday.
    assert.equal(weekday('2026-08-11'), 2);
    assert.equal(weekday('2026-08-16'), 0);
  });
});

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

describe('statistics', () => {
  test('robust location ignores a single wild outlier', () => {
    const clean = [28, 29, 28, 30, 29, 28];
    const dirty = [...clean, 61]; // a missed period log
    const a = robustLocation(clean);
    const b = robustLocation(dirty);
    assert.ok(Math.abs(a - b) < 1.5, `robust estimate moved by ${Math.abs(a - b).toFixed(2)} days`);

    const naive = dirty.reduce((s, x) => s + x, 0) / dirty.length;
    assert.ok(naive > 32, 'the plain mean should be badly dragged, proving the point');
  });

  test('kalman filter follows a drifting series instead of averaging it', () => {
    const drifting = [26, 27, 28, 29, 30, 31, 32];
    const k = kalmanLocalTrend(drifting);
    assert.ok(k.trend > 0.4, `expected positive trend, got ${k.trend.toFixed(2)}`);
    assert.ok(k.next > 32, `expected forecast beyond the last value, got ${k.next.toFixed(2)}`);
  });

  test('highest-density interval finds the tight region of a skewed pmf', () => {
    const p = [0.01, 0.02, 0.3, 0.4, 0.15, 0.06, 0.03, 0.02, 0.01];
    const [lo, hi] = highestDensityInterval(p, 0.8, 0);
    assert.ok(lo >= 1 && hi <= 5, `interval ${lo}..${hi} should hug the mode`);
    const covered = p.slice(lo, hi + 1).reduce((s, x) => s + x, 0);
    assert.ok(covered >= 0.8, `interval covers ${covered.toFixed(3)}`);
  });
});

// ---------------------------------------------------------------------------
// Cycle reconstruction
// ---------------------------------------------------------------------------

function bleedLogs(starts: ISODate[], days = 5): DayLog[] {
  const logs: DayLog[] = [];
  for (const s of starts) {
    for (let i = 0; i < days; i++) {
      logs.push({ date: addDays(s, i), flow: i < 3 ? Flow.Medium : Flow.Light });
    }
  }
  return logs;
}

describe('cycle reconstruction', () => {
  test('groups bleeding days into periods and derives lengths', () => {
    const starts: ISODate[] = ['2026-05-04', '2026-06-01', '2026-06-30'];
    const cycles = buildCycles(bleedLogs(starts), TODAY);
    assert.equal(cycles.length, 3);
    assert.equal(cycles[0].length, 28);
    assert.equal(cycles[1].length, 29);
    assert.equal(cycles[2].length, undefined); // still in progress
    assert.equal(cycles[0].bleedDays, 5);
  });

  test('a one-day gap inside a period does not split the cycle', () => {
    const logs: DayLog[] = [
      { date: '2026-06-01', flow: Flow.Medium },
      { date: '2026-06-02', flow: Flow.Heavy },
      // day 3 not logged as bleeding
      { date: '2026-06-04', flow: Flow.Light },
      { date: '2026-07-01', flow: Flow.Medium },
    ];
    const starts = findPeriodStarts(logs);
    assert.deepEqual(starts, ['2026-06-01', '2026-07-01']);
  });

  test('isolated mid-cycle spotting does not start a new cycle', () => {
    const logs: DayLog[] = [
      ...bleedLogs(['2026-06-01']),
      { date: '2026-06-15', flow: Flow.Spotting },
      ...bleedLogs(['2026-06-29']),
    ];
    const starts = findPeriodStarts(logs);
    assert.deepEqual(starts, ['2026-06-01', '2026-06-29']);
  });

  test('implausible gaps are flagged rather than silently trusted', () => {
    const cycles = buildCycles(bleedLogs(['2026-01-01', '2026-05-01', '2026-05-29']), TODAY);
    assert.equal(cycles[0].suspect, true, '120-day gap should be marked suspect');
    assert.equal(cycles[1].suspect, false);

    const stats = computeStats(cycles);
    assert.equal(stats.n, 1, 'suspect cycles are excluded from the stats');
  });

  test('stats shrink toward the population prior when data is thin', () => {
    const one = computeStats(buildCycles(bleedLogs(['2026-06-01', '2026-06-25']), TODAY));
    // A single 24-day cycle should not convince the model the mean is 24.
    assert.ok(one.meanLength > 25.5, `got ${one.meanLength.toFixed(2)}`);
    assert.ok(one.meanLength < 28.5, 'but it should move off the prior');

    const many = computeStats(
      buildCycles(
        bleedLogs(['2026-01-02', '2026-01-26', '2026-02-19', '2026-03-15', '2026-04-08', '2026-05-02', '2026-05-26']),
        TODAY,
      ),
    );
    assert.ok(Math.abs(many.meanLength - 24) < 1.2, `got ${many.meanLength.toFixed(2)}`);
  });

  test('ovulation is detected from a BBT shift plus an LH surge', () => {
    const start: ISODate = '2026-06-01';
    const logs: DayLog[] = [];
    for (let d = 0; d < 29; d++) {
      const cycleDay = d + 1;
      const log: DayLog = { date: addDays(start, d) };
      if (cycleDay <= 4) log.flow = Flow.Medium;
      log.bbt = cycleDay > 15 ? 36.75 : 36.4;
      if (cycleDay === 14) log.lh = 'positive';
      logs.push(log);
    }
    logs.push({ date: addDays(start, 29), flow: Flow.Medium });

    const cycles = buildCycles(logs, addDays(start, 29));
    assert.ok(cycles[0].ovulationDay !== undefined);
    assert.ok(
      Math.abs(cycles[0].ovulationDay! - 15) <= 1,
      `expected ovulation near day 15, got ${cycles[0].ovulationDay}`,
    );
    assert.equal(cycles[0].ovulationSource, 'fusion');
  });
});

// ---------------------------------------------------------------------------
// Symptom learning
// ---------------------------------------------------------------------------

describe('symptom model', () => {
  const logs = generateDemoLogs(TODAY, { cycles: 10, seed: 7 });
  const cycles = buildCycles(logs, TODAY);
  const models = buildSymptomModels(logs, cycles);
  const byId = new Map(models.map((m) => [m.symptomId, m]));

  test('recognises premenstrual symptoms as anchored to the next period', () => {
    for (const id of ['breast_tenderness', 'bloating', 'irritable']) {
      const m = byId.get(id);
      assert.ok(m, `${id} should have been learned`);
      assert.equal(m!.anchor, 'premenstrual', `${id} anchored to ${m!.anchor}`);
    }
  });

  test('recognises period-anchored symptoms as tied to cycle day', () => {
    const cramps = byId.get('cramps');
    assert.ok(cramps);
    assert.equal(cramps!.anchor, 'onset');
    assert.ok(cramps!.typicalDay <= 3, `cramps peaked on day ${cramps!.typicalDay}`);
  });

  test('recovers roughly the right lead time for a premenstrual symptom', () => {
    // The generator centres breast tenderness 5 days before the next period.
    const m = byId.get('breast_tenderness')!;
    assert.ok(
      Math.abs(m.typicalDay - 5) <= 2,
      `expected ~5 days before, learned ${m.typicalDay}`,
    );
  });

  test('probability rises toward the anchor', () => {
    const m = byId.get('bloating')!;
    assert.ok(m.byDaysBefore[3] > m.byDaysBefore[12], 'closer to the period should be likelier');
  });
});

// ---------------------------------------------------------------------------
// Prediction — the part that has to actually work
// ---------------------------------------------------------------------------

/**
 * Walk-forward backtest. For each of the last few real period starts, rewind to
 * a point mid-cycle, hand the engine only the logs it would have had then, and
 * score the predicted date against what actually happened.
 */
function backtest(
  logs: DayLog[],
  opts: { leadDays: number; useSymptoms?: boolean },
): { errors: number[]; covered: number; naive: number[] } {
  const cycles = buildCycles(logs, TODAY);
  const complete = cycles.filter((c) => c.length !== undefined && !c.suspect);
  const errors: number[] = [];
  const naive: number[] = [];
  let covered = 0;

  // Skip the earliest cycles so there's history to learn from.
  for (let i = Math.max(3, complete.length - 5); i < complete.length; i++) {
    const actualNextStart = complete[i].nextStart!;
    const evalDate = addDays(actualNextStart, -opts.leadDays);
    if (evalDate <= complete[i].start) continue;

    const visible = logs.filter((l) => l.date <= evalDate);
    const p = predict(visible, { today: evalDate, useSymptoms: opts.useSymptoms ?? true });
    errors.push(Math.abs(diffDays(p.nextPeriod.date, actualNextStart)));
    if (p.nextPeriod.earliest <= actualNextStart && actualNextStart <= p.nextPeriod.latest) covered++;

    // Baseline: last period start + plain average of prior cycle lengths.
    const priorLengths = complete.slice(0, i).map((c) => c.length!);
    const avg = Math.round(priorLengths.reduce((s, x) => s + x, 0) / priorLengths.length);
    naive.push(Math.abs(diffDays(addDays(complete[i].start, avg), actualNextStart)));
  }
  return { errors, covered, naive };
}

const meanOf = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(xs.length, 1);

describe('prediction', () => {
  test('produces a coherent prediction from demo data', () => {
    const logs = generateDemoLogs(TODAY, { seed: 11 });
    const p = predict(logs, { today: TODAY });

    assert.ok(p.cycleDay && p.cycleDay > 0);
    assert.ok(p.nextPeriod.date > TODAY, 'next period should be in the future');
    assert.ok(p.nextPeriod.earliest <= p.nextPeriod.date);
    assert.ok(p.nextPeriod.date <= p.nextPeriod.latest);
    assert.ok(p.ovulation.date < p.nextPeriod.date, 'ovulation precedes the period');
    assert.ok(p.fertileWindow.start < p.fertileWindow.end);
    assert.ok(p.nextPeriod.confidence > 0.3, `confidence ${p.nextPeriod.confidence}`);

    const mass = p.nextPeriod.pmf.p.reduce((s, x) => s + x, 0);
    assert.ok(Math.abs(mass - 1) < 1e-6, `pmf sums to ${mass}`);
    assert.ok(p.fertility.length > 0);
    assert.ok(p.insights.length > 0);
  });

  test('luteal phase lands in the physiological range', () => {
    const logs = generateDemoLogs(TODAY, { seed: 3 });
    const p = predict(logs, { today: TODAY });
    const luteal = diffDays(p.ovulation.date, p.nextPeriod.date);
    assert.ok(luteal >= 9 && luteal <= 17, `luteal phase of ${luteal} days is out of range`);
  });

  test('backtests to within a couple of days across many simulated people', () => {
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
    const all: number[] = [];
    const allNaive: number[] = [];
    let covered = 0;
    let total = 0;

    for (const seed of seeds) {
      const logs = generateDemoLogs(TODAY, { cycles: 10, seed });
      const r = backtest(logs, { leadDays: 3 });
      all.push(...r.errors);
      allNaive.push(...r.naive);
      covered += r.covered;
      total += r.errors.length;
    }

    const mae = meanOf(all);
    const naiveMae = meanOf(allNaive);
    const coverage = covered / total;

    assert.ok(total >= 30, `expected a decent sample, got ${total}`);
    assert.ok(mae < 2.6, `engine MAE ${mae.toFixed(2)} days`);
    assert.ok(mae <= naiveMae + 0.05, `engine ${mae.toFixed(2)} vs naive ${naiveMae.toFixed(2)}`);
    assert.ok(coverage > 0.6, `80% interval covered only ${(coverage * 100).toFixed(0)}%`);
  });

  test('symptom evidence roughly halves the error for a calendar-only tracker', () => {
    // The realistic case: someone who logs periods and how they feel, but does
    // not take their temperature or use LH strips. Without the symptom channel
    // the engine can only be a calendar average; with it, the premenstrual
    // pattern carries real information about when the cycle will end.
    const seeds = Array.from({ length: 12 }, (_, i) => i + 11);
    const withSymptoms: number[] = [];
    const without: number[] = [];
    const naive: number[] = [];

    for (const seed of seeds) {
      const logs = generateDemoLogs(TODAY, {
        cycles: 12,
        seed,
        sd: 4.2,
        fertilitySigns: false,
      });
      const a = backtest(logs, { leadDays: 6, useSymptoms: true });
      const b = backtest(logs, { leadDays: 6, useSymptoms: false });
      withSymptoms.push(...a.errors);
      without.push(...b.errors);
      naive.push(...a.naive);
    }

    const symptomMae = meanOf(withSymptoms);
    const calendarMae = meanOf(without);
    const naiveMae = meanOf(naive);

    assert.ok(
      symptomMae < calendarMae * 0.75,
      `symptoms ${symptomMae.toFixed(2)} should clearly beat calendar-only ${calendarMae.toFixed(2)}`,
    );
    assert.ok(symptomMae < 2.2, `symptom-aware MAE was ${symptomMae.toFixed(2)} days`);
    assert.ok(naiveMae > 3, 'the naive baseline should be visibly worse on this cohort');
  });

  test('a late period pushes the prediction forward without any special case', () => {
    const starts: ISODate[] = ['2026-03-05', '2026-04-02', '2026-04-30', '2026-05-28', '2026-06-25'];
    const logs = bleedLogs(starts);
    const onTime = predict(logs, { today: '2026-07-20' });
    const late = predict(logs, { today: '2026-08-05' });

    assert.equal(onTime.daysLate, 0);
    assert.ok(late.daysLate > 5, `expected a late flag, got ${late.daysLate}`);
    assert.ok(late.nextPeriod.date >= '2026-08-05', 'prediction must not sit in the past');
    assert.ok(
      late.nextPeriod.confidence < onTime.nextPeriod.confidence + 0.01,
      'an overdue cycle should not become more confident',
    );
  });

  test('handles a single logged day without throwing', () => {
    const p = predict([{ date: '2026-08-01', flow: Flow.Medium }], { today: TODAY });
    assert.ok(p.nextPeriod.date > TODAY);
    assert.equal(p.stats.n, 0);
    assert.ok(p.cycleDay === 11);
  });

  test('handles an empty history without throwing', () => {
    const p = predict([], { today: TODAY });
    assert.equal(p.cycleDay, undefined);
    assert.ok(p.nextPeriod.confidence < 0.2);
    assert.ok(p.insights.some((i) => i.id === 'no-data'));
  });

  test('cumulative start probability is monotonic and reaches near 1', () => {
    const logs = generateDemoLogs(TODAY, { seed: 5 });
    const p = predict(logs, { today: TODAY });
    const cum = cumulativeStartProbability(p.nextPeriod, 70);
    for (let i = 1; i < cum.length; i++) assert.ok(cum[i] >= cum[i - 1] - 1e-9);
    assert.ok(cum[cum.length - 1] > 0.9, `only reached ${cum[cum.length - 1].toFixed(3)}`);
  });

  test('forecasts symptoms across the predicted period boundary', () => {
    const logs = generateDemoLogs(TODAY, { seed: 9 });
    const p = predict(logs, { today: TODAY });
    const cramps = p.symptomForecast['cramps'];
    assert.ok(cramps && cramps.length > 30);

    // Cramps should spike near the predicted period, not sit flat.
    const peak = cramps.reduce((best, d) => (d.probability > best.probability ? d : best));
    const gap = Math.abs(diffDays(peak.date, p.nextPeriod.date));
    assert.ok(gap <= 4, `cramp peak was ${gap} days from the predicted period start`);
    assert.ok(peak.probability > 0.25, `peak probability only ${peak.probability.toFixed(2)}`);
  });

  test('flags patterns worth raising with a clinician', () => {
    // Cycles consistently under 21 days.
    const starts: ISODate[] = ['2026-05-01', '2026-05-19', '2026-06-06', '2026-06-24', '2026-07-12', '2026-07-30'];
    const p = predict(bleedLogs(starts, 4), { today: TODAY });
    assert.ok(p.insights.some((i) => i.id === 'short-cycles' && i.clinical));
  });
});

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

describe('storage', () => {
  test('export and import round-trip losslessly', () => {
    const logs = generateDemoLogs(TODAY, { cycles: 3, seed: 42 });
    const data = { version: 1, logs, settings: { goal: 'track' as const, theme: 'aurora' as const, showFertility: true, reducedMotion: false, weekStart: 1 as const, demo: true }, updatedAt: '2026-08-11T00:00:00Z' };
    const restored = deserialize(serialize(data));
    assert.equal(restored.logs.length, logs.length);
    assert.deepEqual(restored.logs[0].date, logs[0].date);
    assert.equal(restored.settings.demo, true);
  });

  test('import drops junk instead of trusting it', () => {
    const raw = JSON.stringify({
      logs: [
        { date: 'not-a-date', flow: 3 },
        { date: '2026-02-30', flow: 3 },
        { date: '2026-06-01', flow: 99 },
        { date: '2026-06-02', flow: 3, symptoms: { cramps: 7, bloating: 2 } },
        { date: '2026-06-03', bbt: 900 },
      ],
    });
    const data = deserialize(raw);
    // Rows whose only content was invalid become empty, and empty logs are not
    // stored at all — so just the one genuinely salvageable row survives.
    assert.equal(data.logs.length, 1);
    assert.equal(data.logs[0].date, '2026-06-02');
    assert.deepEqual(data.logs[0].symptoms, { bloating: 2 }, 'intensity 7 is dropped');
  });

  test('upsert replaces by date and keeps order', () => {
    let logs: DayLog[] = [];
    logs = upsertLog(logs, { date: '2026-06-10', flow: Flow.Light });
    logs = upsertLog(logs, { date: '2026-06-01', flow: Flow.Heavy });
    logs = upsertLog(logs, { date: '2026-06-10', flow: Flow.Heavy });
    assert.equal(logs.length, 2);
    assert.equal(logs[0].date, '2026-06-01');
    assert.equal(logs[1].flow, Flow.Heavy);
  });

  test('an emptied log is removed rather than stored blank', () => {
    let logs: DayLog[] = [{ date: '2026-06-10', flow: Flow.Light }];
    logs = upsertLog(logs, { date: '2026-06-10', symptoms: {} });
    assert.equal(logs.length, 0);
  });

  test('merge prefers incoming entries', () => {
    const a: DayLog[] = [{ date: '2026-06-01', flow: Flow.Light }];
    const b: DayLog[] = [{ date: '2026-06-01', flow: Flow.Heavy }, { date: '2026-06-02', flow: Flow.Light }];
    const merged = mergeLogs(a, b);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].flow, Flow.Heavy);
  });

  test('csv export escapes commas and quotes', () => {
    const csv = toCsv([{ date: '2026-06-01', notes: 'rough day, "again"' }]);
    const lines = csv.split('\n');
    assert.ok(lines[1].includes('"rough day, ""again"""'));
  });
});
