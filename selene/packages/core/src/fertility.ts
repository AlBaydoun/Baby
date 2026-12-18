import { clamp, normalize } from './stats';
import type { HormoneLevels, Phase } from './types';

/**
 * Probability that a single act of intercourse on a given day relative to
 * ovulation results in conception (day 0 = ovulation day).
 *
 * Shape follows the classic six-day fertile window: sperm survive several days
 * in fertile cervical mucus, the egg only about a day, so the window opens
 * ~5 days before ovulation, peaks a day or two before it, and shuts almost
 * immediately after. Values are the conventional per-act estimates for couples
 * not trying to avoid pregnancy — indicative, not a guarantee in either
 * direction.
 */
export const CONCEPTION_BY_OFFSET: Record<number, number> = {
  [-6]: 0.01,
  [-5]: 0.04,
  [-4]: 0.09,
  [-3]: 0.16,
  [-2]: 0.24,
  [-1]: 0.28,
  [0]: 0.22,
  [1]: 0.08,
  [2]: 0.01,
};

export const FERTILE_OFFSET_MIN = -6;
export const FERTILE_OFFSET_MAX = 2;

export function conceptionAtOffset(offset: number): number {
  return CONCEPTION_BY_OFFSET[offset] ?? 0;
}

/**
 * Spread the per-act conception curve over an uncertain ovulation day.
 *
 * `ovulationPmf[i]` is P(ovulation on day `i + offset` from the reference
 * date). The result is P(conception | intercourse) for each day in the same
 * frame — which is why a wide, unsure ovulation estimate produces a long, low
 * fertile plateau rather than a confident spike.
 */
export function conceptionCurve(
  ovulationPmf: readonly number[],
  length: number,
): number[] {
  const out = new Array(length).fill(0);
  for (let i = 0; i < ovulationPmf.length; i++) {
    const w = ovulationPmf[i];
    if (w <= 0) continue;
    for (let off = FERTILE_OFFSET_MIN; off <= FERTILE_OFFSET_MAX; off++) {
      const idx = i + off;
      if (idx < 0 || idx >= length) continue;
      out[idx] += w * conceptionAtOffset(off);
    }
  }
  return out;
}

/** Cumulative probability of *not* conceiving across a run of fertile days. */
export function cumulativeConception(daily: readonly number[]): number {
  let miss = 1;
  for (const p of daily) miss *= 1 - clamp(p, 0, 1);
  return 1 - miss;
}

/**
 * Which phase a given cycle day falls in.
 *
 * `ovulationDay` and `length` are the *predicted* values for this cycle, so
 * the boundaries move with the person rather than sitting at textbook days.
 */
export function phaseFor(
  cycleDay: number,
  bleedDays: number,
  ovulationDay: number,
  length: number,
): Phase {
  if (cycleDay <= Math.max(1, Math.round(bleedDays))) return 'menstrual';
  if (cycleDay === Math.round(ovulationDay)) return 'ovulation';
  if (cycleDay >= ovulationDay - 5 && cycleDay <= ovulationDay + 1) return 'fertile';
  if (cycleDay < ovulationDay) return 'follicular';
  return cycleDay <= length ? 'luteal' : 'luteal';
}

export const PHASE_LABELS: Record<Phase, string> = {
  menstrual: 'Менструация',
  follicular: 'Фолликулярная фаза',
  fertile: 'Фертильное окно',
  ovulation: 'Овуляция',
  luteal: 'Лютеиновая фаза',
};

export const PHASE_BLURBS: Record<Phase, string> = {
  menstrual:
    'Эндометрий обновляется, уровень гормонов самый низкий. Энергии часто меньше — отдых сейчас действительно работает на вас.',
  follicular:
    'Эстроген растёт, фолликулы созревают. Обычно в этот период улучшаются энергия, настроение и кожа.',
  fertile:
    'Эстроген на пике, слизь становится скользкой и тянущейся. Это окно, когда возможно зачатие.',
  ovulation:
    'После пика ЛГ фолликул выпускает яйцеклетку. Иногда ощущается лёгкая боль с одной стороны; либидо часто на максимуме.',
  luteal:
    'Прогестерон растёт, затем падает. Предменструальные симптомы обычно собираются в последние дни этой фазы.',
};

/**
 * Illustrative hormone levels for a point in the cycle, each 0..1.
 *
 * These are smooth curve fits to the textbook shape of a cycle, scaled to the
 * user's own predicted ovulation day and cycle length. They exist to drive the
 * visuals and to make the phases legible — they are not measurements, and
 * nothing in the prediction engine consumes them.
 */
export function hormoneLevels(
  cycleDay: number,
  ovulationDay: number,
  length: number,
  bleedDays = 5,
): HormoneLevels {
  const ov = clamp(ovulationDay, 8, Math.max(9, length - 8));
  const L = Math.max(length, 18);
  const bump = (center: number, width: number, height = 1) =>
    height * Math.exp(-((cycleDay - center) ** 2) / (2 * width * width));

  // Estrogen: a tall follicular peak just before ovulation, then a smaller
  // luteal shoulder.
  const estrogen = clamp(
    0.10 + bump(ov - 1.5, ov / 3.6, 0.80) + bump(ov + (L - ov) * 0.45, (L - ov) / 3, 0.34),
    0,
    1,
  );

  // Progesterone: near zero until ovulation, mid-luteal peak, then collapse
  // in the last days — the fall is what triggers the period.
  const lutealSpan = Math.max(L - ov, 8);
  const progesterone = clamp(
    cycleDay <= ov
      ? 0.04
      : 0.04 + bump(ov + lutealSpan * 0.5, lutealSpan / 3.1, 0.95) * (1 - clamp((cycleDay - (L - 2)) / 3, 0, 0.9)),
    0,
    1,
  );

  // LH: flat with a sharp surge a day before ovulation.
  const lh = clamp(0.1 + bump(ov - 1, 0.85, 0.95), 0, 1);

  // FSH: early-follicular rise that recruits the follicle, plus a small
  // mid-cycle blip.
  const fsh = clamp(
    0.18 + bump(Math.max(bleedDays - 1, 2), 3.2, 0.6) + bump(ov - 1, 1.2, 0.35),
    0,
    1,
  );

  // Testosterone: gentle mid-cycle rise tracking libido.
  const testosterone = clamp(0.25 + bump(ov, 4.5, 0.5), 0, 1);

  return { estrogen, progesterone, lh, fsh, testosterone };
}

/**
 * Ovulation-day PMF derived from the predicted *next period* PMF.
 *
 * Working backwards from the next period is the right direction: the luteal
 * phase is the stable part of the cycle (typically 12-14 days), whereas the
 * follicular phase is what stretches and shrinks. `lutealSd` adds the
 * remaining uncertainty in that constant.
 */
export function ovulationPmfFromPeriod(
  periodPmf: readonly number[],
  lutealLength: number,
  lutealSd = 1.2,
): { pmf: number[]; shift: number } {
  const radius = Math.max(1, Math.ceil(lutealSd * 3));
  const kernel: number[] = [];
  for (let i = -radius; i <= radius; i++) {
    kernel.push(Math.exp(-(i * i) / (2 * lutealSd * lutealSd)));
  }
  const k = normalize(kernel);

  const out = new Array(periodPmf.length + kernel.length - 1).fill(0);
  for (let i = 0; i < periodPmf.length; i++) {
    if (periodPmf[i] <= 0) continue;
    for (let j = 0; j < k.length; j++) out[i + j] += periodPmf[i] * k[j];
  }
  // The convolution shifts indices by `radius`; ovulation sits `lutealLength`
  // days before the period.
  const shift = -Math.round(lutealLength) - radius;
  return { pmf: normalize(out), shift };
}
