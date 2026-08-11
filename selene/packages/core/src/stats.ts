/**
 * Small statistics toolkit used by the prediction engine.
 *
 * Cycle data is short (often 3-12 observations), noisy, and contains genuine
 * outliers (a missed log turns two cycles into one 60-day monster). Everything
 * here is therefore either robust, recency-weighted, or both.
 */

export function sum(xs: readonly number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return s;
}

export function mean(xs: readonly number[]): number {
  return xs.length ? sum(xs) / xs.length : 0;
}

export function median(xs: readonly number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * clamp(q, 0, 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function stdev(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1));
}

/** Median absolute deviation, scaled to be a consistent estimator of σ. */
export function mad(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = median(xs);
  return 1.4826 * median(xs.map((x) => Math.abs(x - m)));
}

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Exponential recency weights, oldest first: `λ^(n-1-i)`.
 * λ = 1 gives equal weight; λ = 0.8 makes a cycle from a year ago count for
 * about a tenth of last month's.
 */
export function recencyWeights(n: number, lambda = 0.85): number[] {
  const w: number[] = [];
  for (let i = 0; i < n; i++) w.push(Math.pow(lambda, n - 1 - i));
  return w;
}

export function weightedMean(xs: readonly number[], w: readonly number[]): number {
  const tw = sum(w as number[]);
  if (!tw) return mean(xs);
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i] * w[i];
  return s / tw;
}

export function weightedMedian(xs: readonly number[], w: readonly number[]): number {
  if (!xs.length) return 0;
  const pairs = xs.map((x, i) => [x, w[i] ?? 1] as const).sort((a, b) => a[0] - b[0]);
  const total = sum(pairs.map((p) => p[1]));
  if (total <= 0) return median(xs);
  let acc = 0;
  for (const [x, weight] of pairs) {
    acc += weight;
    if (acc >= total / 2) return x;
  }
  return pairs[pairs.length - 1][0];
}

/**
 * Tukey biweight M-estimator of location, computed by IRLS and seeded from the
 * weighted median. Points more than `c`·σ from the centre are fully discarded,
 * which is exactly the behaviour we want for a cycle that swallowed a missed
 * log.
 */
export function robustLocation(
  xs: readonly number[],
  w?: readonly number[],
  c = 4.685,
): number {
  if (xs.length === 0) return 0;
  if (xs.length === 1) return xs[0];
  const weights = w ?? recencyWeights(xs.length);
  let mu = weightedMedian(xs, weights);
  const scale = Math.max(mad(xs), 0.5);

  for (let iter = 0; iter < 24; iter++) {
    let num = 0;
    let den = 0;
    for (let i = 0; i < xs.length; i++) {
      const u = (xs[i] - mu) / (c * scale);
      const bi = Math.abs(u) < 1 ? (1 - u * u) ** 2 : 0;
      const ww = bi * weights[i];
      num += ww * xs[i];
      den += ww;
    }
    if (den === 0) break;
    const next = num / den;
    if (Math.abs(next - mu) < 1e-9) {
      mu = next;
      break;
    }
    mu = next;
  }
  return mu;
}

/** Weighted least-squares slope of `xs` against its index. */
export function weightedSlope(xs: readonly number[], w?: readonly number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  const weights = w ?? recencyWeights(n);
  const tw = sum(weights as number[]);
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += (weights[i] * i) / tw;
    my += (weights[i] * xs[i]) / tw;
  }
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += weights[i] * (i - mx) * (xs[i] - my);
    den += weights[i] * (i - mx) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

export function normalPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(sigma, 1e-6);
  const z = (x - mu) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

/** Abramowitz & Stegun 7.1.26 — plenty accurate for a UI. */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(x: number, mu = 0, sigma = 1): number {
  return 0.5 * (1 + erf((x - mu) / (Math.max(sigma, 1e-6) * Math.SQRT2)));
}

export function logGamma(z: number): number {
  // Lanczos approximation, g = 7, n = 9.
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Student-t density with `nu` degrees of freedom, location `mu`, scale `s`. */
export function studentTPdf(x: number, nu: number, mu = 0, s = 1): number {
  const scale = Math.max(s, 1e-6);
  const z = (x - mu) / scale;
  const lg = logGamma((nu + 1) / 2) - logGamma(nu / 2);
  const norm = lg - 0.5 * Math.log(nu * Math.PI) - Math.log(scale);
  return Math.exp(norm - ((nu + 1) / 2) * Math.log(1 + (z * z) / nu));
}

/** Normalise an array so it sums to 1. Returns a uniform PMF if it can't. */
export function normalize(p: readonly number[]): number[] {
  const t = sum(p as number[]);
  if (!(t > 0) || !Number.isFinite(t)) return p.map(() => 1 / Math.max(p.length, 1));
  return p.map((x) => x / t);
}

export function pmfMean(p: readonly number[], offset = 0): number {
  let m = 0;
  for (let i = 0; i < p.length; i++) m += (i + offset) * p[i];
  return m;
}

export function pmfMode(p: readonly number[], offset = 0): number {
  let best = 0;
  let bi = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] > best) {
      best = p[i];
      bi = i;
    }
  }
  return bi + offset;
}

/**
 * Shortest contiguous interval covering at least `coverage` of the mass.
 * Preferred over percentile intervals here because a skewed cycle-length
 * distribution should report "day 27-31", not a symmetric band around a mean
 * that never happens.
 */
export function highestDensityInterval(
  p: readonly number[],
  coverage = 0.8,
  offset = 0,
): [number, number] {
  const n = p.length;
  if (!n) return [offset, offset];
  let bestLo = 0;
  let bestHi = n - 1;
  let bestWidth = Infinity;
  let lo = 0;
  let acc = 0;
  for (let hi = 0; hi < n; hi++) {
    acc += p[hi];
    while (acc - p[lo] >= coverage && lo < hi) {
      acc -= p[lo];
      lo++;
    }
    if (acc >= coverage && hi - lo < bestWidth) {
      bestWidth = hi - lo;
      bestLo = lo;
      bestHi = hi;
    }
  }
  return [bestLo + offset, bestHi + offset];
}

/** Discrete convolution of two PMFs. */
export function convolve(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0) continue;
    for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  }
  return out;
}

/** Gaussian blur of a sequence, used to smooth sparse symptom histograms. */
export function smooth(xs: readonly number[], sigma = 1): number[] {
  if (sigma <= 0) return [...xs];
  const radius = Math.max(1, Math.ceil(sigma * 3));
  const kernel: number[] = [];
  for (let i = -radius; i <= radius; i++) kernel.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const out: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    let acc = 0;
    let wacc = 0;
    for (let k = -radius; k <= radius; k++) {
      const idx = i + k;
      if (idx < 0 || idx >= xs.length) continue;
      const w = kernel[k + radius];
      acc += xs[idx] * w;
      wacc += w;
    }
    // Renormalise by the weight that actually landed inside the array, so the
    // ends of the sequence keep their level instead of fading to zero.
    out.push(wacc > 0 ? acc / wacc : 0);
  }
  return out;
}

/** Shannon entropy in bits, normalised to 0..1 against a uniform PMF. */
export function normalizedEntropy(p: readonly number[]): number {
  const n = p.length;
  if (n <= 1) return 0;
  let h = 0;
  for (const x of p) if (x > 0) h -= x * Math.log2(x);
  return h / Math.log2(n);
}

/**
 * Local-level + trend Kalman filter over a 1-D series.
 *
 * Cycle length genuinely drifts — with age, stress, weight, breastfeeding,
 * perimenopause. A plain average lags behind that drift; this tracks it and
 * reports how uncertain the next observation is, including process noise.
 */
export interface KalmanResult {
  level: number;
  trend: number;
  /** Predictive variance for the next observation. */
  predictiveVar: number;
  /** One-step-ahead prediction. */
  next: number;
}

export function kalmanLocalTrend(
  xs: readonly number[],
  opts: { processNoise?: number; trendNoise?: number; measurementNoise?: number } = {},
): KalmanResult {
  const q = opts.processNoise ?? 0.6;
  const qt = opts.trendNoise ?? 0.02;
  const r = Math.max(opts.measurementNoise ?? 4, 0.5);

  if (xs.length === 0) {
    return { level: 28.5, trend: 0, predictiveVar: r + q, next: 28.5 };
  }
  if (xs.length === 1) {
    return { level: xs[0], trend: 0, predictiveVar: r + q, next: xs[0] };
  }

  let level = xs[0];
  let trend = 0;
  // Covariance of [level, trend].
  let p00 = 16;
  let p01 = 0;
  let p10 = 0;
  let p11 = 1;

  for (let i = 1; i < xs.length; i++) {
    // Predict: level += trend.
    level = level + trend;
    const np00 = p00 + p01 + p10 + p11 + q;
    const np01 = p01 + p11;
    const np10 = p10 + p11;
    const np11 = p11 + qt;
    p00 = np00;
    p01 = np01;
    p10 = np10;
    p11 = np11;

    // Update against the observation.
    const s = p00 + r;
    const k0 = p00 / s;
    const k1 = p10 / s;
    const resid = xs[i] - level;
    level += k0 * resid;
    trend += k1 * resid;
    const u00 = (1 - k0) * p00;
    const u01 = (1 - k0) * p01;
    const u10 = p10 - k1 * p00;
    const u11 = p11 - k1 * p01;
    p00 = u00;
    p01 = u01;
    p10 = u10;
    p11 = u11;
  }

  const predVar = p00 + 2 * p01 + p11 + q + r;
  return { level, trend, predictiveVar: Math.max(predVar, 0.25), next: level + trend };
}

/** Deterministic PRNG so demo data and visuals are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller, driven by a supplied uniform generator. */
export function gaussian(rand: () => number, mu = 0, sigma = 1): number {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
