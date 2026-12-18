import { DAY_FORMS, daysWord, formatShort, plural, relativeDays } from './date';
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

const CYCLE_FORMS: [string, string, string] = ['цикл', 'цикла', 'циклов'];
const CYCLE_GEN_FORMS: [string, string, string] = ['цикле', 'циклах', 'циклах'];
const cycles = (n: number) => `${n} ${plural(n, CYCLE_FORMS)}`;
const inCycles = (n: number) => `${n} ${plural(n, CYCLE_GEN_FORMS)}`;
const fmt = (x: number) => x.toFixed(1).replace('.', ',');

/**
 * Turn the model into plain-language observations.
 *
 * Framing rules, applied consistently: describe what the data shows, never
 * diagnose. Where a pattern is one that clinicians ask about, say so and
 * suggest raising it — flagged with `clinical` so the UI can present it
 * calmly rather than as an alarm.
 */
export function buildInsights(input: InsightInput): Insight[] {
  const { stats, cycles: allCycles, symptomModels, daysLate, nextPeriod, today } = input;
  const out: Insight[] = [];
  const complete = usableCycles(allCycles);
  const n = complete.length;

  // ---- data coverage -----------------------------------------------------
  if (n === 0) {
    out.push({
      id: 'no-data',
      level: 'info',
      title: 'Пока по учебнику',
      body: 'Полных циклов ещё нет, поэтому прогноз опирается на среднее значение — 28,5 дня. Отметьте начало и конец одной менструации, и модель перейдёт на ваш собственный ритм.',
    });
  } else if (n < 3) {
    out.push({
      id: 'thin-data',
      level: 'info',
      title: `Изучаю ваш ритм — ${cycles(n)} за плечами`,
      body: 'Оценки пока тянутся к среднему по популяции. Примерно с третьего-четвёртого цикла они становятся в основном вашими, и окно прогноза заметно сужается.',
    });
  }

  // ---- lateness ----------------------------------------------------------
  if (daysLate > 0) {
    const severe = daysLate >= 7;
    out.push({
      id: 'late',
      level: severe ? 'attention' : 'notice',
      title: `Задержка: ${daysWord(daysLate)}`,
      body: severe
        ? 'Цикл, удлинившийся на неделю и больше, бывает по самым обычным причинам — поездки, болезнь, стресс, недосып, изменения в нагрузках или весе. Если беременность возможна, тест — самый быстрый способ это проверить. Повторяющиеся задержки стоит обсудить с врачом.'
        : 'Это всё ещё в пределах обычных колебаний. Прогноз уже сдвинулся с учётом задержки.',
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
        title: 'Длина цикла сильно меняется',
        body: `Ваши циклы длились от ${stats.shortest} до ${stats.longest} ${plural(stats.longest ?? 0, DAY_FORMS)}. При таком разбросе любой прогноз — это диапазон, а не точка, поэтому он показан полосой. Устойчивую нерегулярность может помочь разобрать врач.`,
        clinical: spread >= 16,
      });
    } else if (stats.regularity >= 78) {
      out.push({
        id: 'regular',
        level: 'info',
        title: `Очень стабильный цикл — ${stats.regularity}/100`,
        body: `Длина вашего цикла держится в пределах примерно ±${fmt(stats.sdLength)} дня. Именно эта стабильность позволяет прогнозировать так точно.`,
      });
    }
  }

  // ---- length extremes ---------------------------------------------------
  if (n >= 3 && stats.meanLength < 21) {
    out.push({
      id: 'short-cycles',
      level: 'attention',
      title: 'Циклы короткие',
      body: `В среднем около ${fmt(stats.meanLength)} дня. Если цикл стабильно короче 21 дня, об этом стоит сказать врачу — это частая и обычно несложная проверка.`,
      clinical: true,
    });
  }
  if (n >= 3 && stats.meanLength > 35) {
    out.push({
      id: 'long-cycles',
      level: 'attention',
      title: 'Циклы длинные',
      body: `В среднем около ${fmt(stats.meanLength)} дня. Циклы стабильно длиннее 35 дней — ещё одна закономерность, о которой врачу полезно знать.`,
      clinical: true,
    });
  }

  // ---- luteal phase ------------------------------------------------------
  const withOv = complete.filter((c) => c.ovulationDay !== undefined);
  if (withOv.length >= 2 && stats.lutealLength < 10.5) {
    out.push({
      id: 'short-luteal',
      level: 'notice',
      title: 'Короткая лютеиновая фаза',
      body: `По подтверждённым дням овуляции до следующей менструации проходит в среднем около ${fmt(stats.lutealLength)} дня. Если вы планируете беременность, фазу короче примерно 10 дней стоит упомянуть врачу.`,
      clinical: true,
    });
  }

  // ---- bleeding length ---------------------------------------------------
  if (stats.meanBleedDays >= 7.5) {
    out.push({
      id: 'long-bleed',
      level: 'notice',
      title: 'Менструация длится неделю и дольше',
      body: `Кровотечение в среднем длится ${fmt(stats.meanBleedDays)} дня. Если это стабильно больше 7 дней, особенно при обильных выделениях или усталости, стоит сказать об этом врачу.`,
      clinical: true,
    });
  }

  // ---- drift -------------------------------------------------------------
  if (n >= 5 && Math.abs(stats.trendPerCycle) >= 0.55) {
    const dir = stats.trendPerCycle > 0 ? 'удлиняются' : 'укорачиваются';
    out.push({
      id: 'trend',
      level: 'info',
      title: `Циклы постепенно ${dir}`,
      body: `Примерно на ${fmt(Math.abs(stats.trendPerCycle))} дня за цикл по недавней истории. Прогноз следует за этим сдвигом, а не усредняет его.`,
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
      title: `${label}: примерно за ${daysWord(m.typicalDay)} до менструации`,
      body: `Замечено в ${inCycles(m.cyclesSeen)}. Этот симптом привязан к *концу* цикла, а не к дате в календаре, поэтому когда вы его отмечаете, прогноз действительно сдвигается.`,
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
      title: `${label}: пик около ${m.typicalDay}-го дня цикла`,
      body: `Отмечено в ${inCycles(m.cyclesSeen)}, чаще всего с интенсивностью ${fmt(m.meanIntensity)} из 3.`,
    });
  }

  // ---- the headline ------------------------------------------------------
  out.unshift({
    id: 'next-period',
    level: 'info',
    title: `Следующая менструация ${relativeDays(today, nextPeriod.date)}`,
    body: `Вероятнее всего ${formatShort(nextPeriod.date)}, окно 80%: ${formatShort(nextPeriod.earliest)} – ${formatShort(nextPeriod.latest)}. Уверенность ${Math.round(nextPeriod.confidence * 100)}%.`,
  });

  return out;
}
